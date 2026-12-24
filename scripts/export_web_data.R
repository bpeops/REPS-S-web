# ==============================================================================
# REPS-S web export
#
# Writes the static data files the React site (8-web/) loads, one per chart
# family, into 8-web/public/data/. Mirrors the data preparation in
# 5-shiny/threshold_dashboard/app_v7.R so the site shows the same numbers.
#
# Run from the project root:   Rscript 8-web/scripts/export_web_data.R
#
# De-identification (PI, 2026-12-16): participant-level rows may be published
# as long as the original study IDs are gone. Studies appear only as "Study N"
# (collaborators' numbering, content/study_key.csv, which is never shipped);
# participants only as row codes. Columns no chart uses (exact age, BMI,
# duration) are left out. The checks at the end stop the export if any of that
# slips through.
# ==============================================================================

suppressPackageStartupMessages({
  library(dplyr)
  library(tidyr)
  library(jsonlite)
  library(readr)
  library(yaml)
})

root <- normalizePath(".")
if (!dir.exists(file.path(root, "3-outputs", "app")))
  stop("Run from the project root (the folder holding 3-outputs/ and 8-web/).", call. = FALSE)

app_dir     <- file.path(root, "3-outputs", "app")
proc_dir    <- file.path(root, "2-processed")
content_dir <- file.path(root, "5-shiny", "threshold_dashboard", "content")
out_dir     <- file.path(root, "8-web", "public", "data")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

CONTROL_LABEL <- "NoEx"

# ---- Study numbering ------------------------------------------------------------
study_key <- read_csv(file.path(content_dir, "study_key.csv"), show_col_types = FALSE)
study_number <- setNames(as.integer(study_key$study), study_key$study_acronym)
pseudo_study <- function(x) {
  x <- as.character(x)
  numbered <- grepl("^Study [0-9]+$", x)
  unknown <- setdiff(unique(x[!numbered]), names(study_number))
  if (length(unknown)) stop("Study names missing from study_key.csv: ", paste(unknown, collapse = ", "), call. = FALSE)
  ifelse(numbered, x, paste("Study", study_number[x]))
}

# ---- Sources (same as app_v7.R) ----------------------------------------------------
metric_lookup <- fromJSON(file.path(app_dir, "metric_labels.json")) %>% as_tibble()

gated_all <- bind_rows(
  fromJSON(file.path(app_dir, "thresholds.json")) %>% as_tibble(),
  fromJSON(file.path(app_dir, "thresholds_size.json")) %>% as_tibble()
) %>% left_join(metric_lookup, by = "exercise_metric")

manifest_strength <- fromJSON(file.path(app_dir, "manifest.json"))
manifest_size     <- fromJSON(file.path(app_dir, "manifest_size.json"))

lab_mdc <- bind_rows(
  fromJSON(file.path(app_dir, "per_laboratory_mdc.json")) %>% as_tibble(),
  fromJSON(file.path(app_dir, "per_laboratory_mdc_size.json")) %>% as_tibble()
) %>% janitor::clean_names() %>%
  mutate(laboratory = pseudo_study(laboratory))

percent_attaining <- bind_rows(
  fromJSON(file.path(app_dir, "percent_attaining.json")) %>% as_tibble(),
  fromJSON(file.path(app_dir, "percent_attaining_size.json")) %>% as_tibble()
)

posterior_draws <- bind_rows(
  read_rds(file.path(app_dir, "posterior_draws.rds")),
  read_rds(file.path(app_dir, "posterior_draws_size.rds"))
)

participant_raw <- read_rds(file.path(proc_dir, "ancova_ready_data_with_thresholds.rds"))

# ---- Display labels and units (web only) ----------------------------------------
# metric_labels.json carries data-collection leftovers ("uM^2" reads as
# micromolar, "Specify Muscle", "; unit") and no units for the FMQ ratios. The
# site shows these labels instead; joins still use the original labels/ids.
# FMQ (functional muscle quality) ratios are reported unitless (confirmed by
# the study team 2026-12-16), so they carry an empty unit.
display <- tribble(
  ~id,                                       ~label,                                        ~unit,
  "chest_press_1rm_kg",                      "Chest Press 1RM (kg)",                        "kg",
  "leg_extension_1rm_kg",                    "Leg Extension 1RM (kg)",                      "kg",
  "leg_press_1rm_kg",                        "Leg Press 1RM (kg)",                          "kg",
  "fmq_leg_extension_leg_lean_mass",         "FMQ: Leg Extension / Leg Lean Mass",          "",
  "fmq_leg_extension_thigh_lean_mass",       "FMQ: Leg Extension / Thigh Lean Mass",        "",
  "fmq_leg_press_leg_lean_mass",             "FMQ: Leg Press / Leg Lean Mass",              "",
  "fmq_leg_press_thigh_lean_mass",           "FMQ: Leg Press / Thigh Lean Mass",            "",
  "body_fat_percent",                        "Body Fat (%)",                                "%",
  "dxa_appendicular_lean_mass_g",            "DXA Appendicular Lean Mass (g)",              "g",
  "dxa_arm_lean_mass_g",                     "DXA Arm Lean Mass (g)",                       "g",
  "dxa_bilateral_thigh_lean_mass_g",         "DXA Bilateral Thigh Lean Mass (g)",           "g",
  "dxa_fat_free_mass_g",                     "DXA Fat-Free Mass (g)",                       "g",
  "dxa_fat_mass_g",                          "DXA Fat Mass (g)",                            "g",
  "dxa_lean_mass_g",                         "DXA Lean Mass (g)",                           "g",
  "dxa_legs_lean_mass_g",                    "DXA Legs Lean Mass (g)",                      "g",
  "dxa_trunk_lean_mass_g",                   "DXA Trunk Lean Mass (g)",                     "g",
  "mean_fiber_csa_specify_muscle_u_m_2",     "Mean Fiber CSA (µm²)",                        "µm²",
  "type_i_fiber_csa_specify_muscle_u_m_2",   "Type I Fiber CSA (µm²)",                      "µm²",
  "type_ii_fiber_csa_specify_muscle_u_m_2",  "Type II Fiber CSA (µm²)",                     "µm²",
  "ultrasound_muscle_csa_cm_2_unit",         "Ultrasound Muscle CSA (cm²)",                 "cm²"
)
missing_display <- setdiff(metric_lookup$exercise_metric, display$id)
if (length(missing_display))
  stop("No display label for: ", paste(missing_display, collapse = ", "),
       " -- add it to the display table in export_web_data.R.", call. = FALSE)
# The 1RM rule (MDC 95* footnote) must follow the original labels.
stopifnot(identical(sort(display$id[grepl("1RM", display$label)]),
                    sort(metric_lookup$exercise_metric[grepl("1RM", metric_lookup$label)])))

domain_order <- c("Strength / Performance", "Functional Muscle Quality",
                  "Body Composition (DXA)", "Muscle Size - Fiber Type", "Muscle Size - Imaging")

# Helpers ----------------------------------------------------------------------------
num <- function(x, digits = 6) ifelse(is.na(x), NA, signif(x, digits))
write_out <- function(x, name) {
  path <- file.path(out_dir, name)
  write_json(x, path, auto_unbox = TRUE, na = "null", null = "null", digits = NA)
  cat(sprintf("  %-26s %7.1f KB\n", name, file.size(path) / 1024))
  invisible(path)
}

# ==============================================================================
# 1. outcomes.json -- threshold cards, clinician gauge, interval plot, results
#    table, threshold lines on the waterfall and trainer charts
# ==============================================================================
# thresholds_for() in app_v7.R: a missing model row = "Not modeled" (null here);
# a row whose estimate is NA = "Failed QA" (est null).
threshold_from <- function(d, model_name, stem) {
  r <- d %>% filter(model == model_name) %>% slice(1)
  if (nrow(r) == 0) return(NULL)
  list(est = num(r[[paste0(stem, "_rep")]]), lo = num(r[[paste0(stem, "_lo")]]),
       hi = num(r[[paste0(stem, "_hi")]]), qa_pass = isTRUE(r$qa_pass))
}

outcomes <- metric_lookup %>%
  left_join(display %>% rename(exercise_metric = id, display_label = label), by = "exercise_metric") %>%
  arrange(match(domain, domain_order), display_label) %>%
  rowwise() %>%
  group_map(function(m, ...) {
    d <- gated_all %>% filter(exercise_metric == m$exercise_metric)
    list(
      id = m$exercise_metric,
      label = m$display_label,
      unit = m$unit,
      domain = m$domain,
      is_1rm = grepl("1RM", m$label, fixed = TRUE),
      thresholds = list(
        swc02 = threshold_from(d, "SWC", "swc_0.2_pct"),
        swc05 = threshold_from(d, "SWC", "swc_0.5_pct"),
        mcid  = threshold_from(d, "MCID", "mcid_pct"),
        mdc95 = threshold_from(d, "MDC", "mdc95_pct")
      ),
      # One row per fitted model, for the Researcher results table.
      models = lapply(seq_len(nrow(d)), function(i) {
        r <- d[i, ]
        list(model = r$model, n = r$n, n_studies = r$n_studies, n_labs = r$n_labs,
             swc02 = num(r$swc_0.2_pct_rep), swc05 = num(r$swc_0.5_pct_rep),
             mdc95 = num(r$mdc95_pct_rep), mcid = num(r$mcid_pct_rep),
             qa_pass = isTRUE(r$qa_pass), qa_note = if (is.na(r$qa_note)) NULL else r$qa_note)
      })
    )
  })

# ==============================================================================
# 2. participants.json -- Researcher waterfall, Trainer columns, study lists
#    Columnar (one array per field) to keep the file small.
# ==============================================================================
label_to_id <- setNames(metric_lookup$exercise_metric, metric_lookup$label)

participants <- participant_raw %>%
  filter(exercise_metric %in% metric_lookup$label,
         training_rx != CONTROL_LABEL,
         !is.na(val_pre), !is.na(val_post)) %>%
  mutate(perc_change = if_else(val_pre == 0, NA_real_, ((val_post - val_pre) / val_pre) * 100)) %>%
  drop_na(perc_change) %>%
  mutate(pid = sprintf("P%05d", row_number()),
         study = pseudo_study(study_acronym),
         outcome = unname(label_to_id[exercise_metric])) %>%
  # Explicit allowlist: anything not named here (study_acronym, uid, age_years,
  # bmi, duration_weeks, ...) never leaves R.
  transmute(pid, outcome, study,
            pct = num(perc_change), pre = num(val_pre), post = num(val_post),
            sex = sex_m_f, age_group, freq = as.integer(frequency_d_wk), rx = training_rx)
rm(participant_raw)

# ==============================================================================
# 3. lab_mdc.json -- Researcher "MDC by study" plot
# ==============================================================================
lab_out <- lab_mdc %>%
  transmute(outcome = unname(label_to_id[outcome]), study = laboratory,
            retest_pairs, sem_pct = num(sem_percent), mdc95_pct = num(mdc95_percent),
            learning_effect_pct = num(learning_effect_percent))
if (anyNA(lab_out$outcome)) stop("Per-lab MDC rows with an unknown outcome label.", call. = FALSE)

# ==============================================================================
# 4. percent_attaining.json -- Researcher "% reaching each threshold" plot
# ==============================================================================
quantity_display <- c(SWC0.2 = "SWC 0.2", SWC0.5 = "SWC 0.5", MCID = "MCID", MDC95 = "MDC 95")
attain_out <- percent_attaining %>%
  filter(!is.na(pct_at_median)) %>%
  transmute(outcome = exercise_metric, threshold = unname(quantity_display[quantity]),
            data_included, n = N, n_studies = N_studies,
            pct_at_median = num(pct_at_median),
            pct_at_lo = num(pct_at_threshold_lo), pct_at_hi = num(pct_at_threshold_hi))

# ==============================================================================
# 5. posterior_density.json -- Researcher prior/posterior plot
#    Same density() call as app_v7.R (256 points, from = 0), done once here
#    instead of shipping ~168,000 raw draws.
# ==============================================================================
headline_quantity <- c(SWC = "swc_0.5_pct", MDC = "mdc95_pct", MCID = "mcid_pct")
density_out <- posterior_draws %>%
  filter(paste(model, quantity) %in% paste(names(headline_quantity), headline_quantity)) %>%
  group_by(outcome = exercise_metric, model, source) %>%
  group_modify(~ {
    dens <- density(.x$value, n = 256, from = 0)
    tibble(x = list(num(dens$x, 5)), y = list(num(dens$y, 5)))
  }) %>% ungroup()
density_out <- lapply(seq_len(nrow(density_out)), function(i) {
  r <- density_out[i, ]
  list(outcome = r$outcome, model = r$model, source = r$source, x = r$x[[1]], y = r$y[[1]])
})

# ==============================================================================
# 6. study_summaries.json -- intervention summaries (PMIDs approved by the PI)
# ==============================================================================
summaries <- read_yaml(file.path(content_dir, "study_summaries.yml"))
summaries_out <- setNames(
  lapply(summaries, function(s) s[setdiff(names(s), "study")]),
  paste("Study", vapply(summaries, `[[`, numeric(1), "study"))
)

# ==============================================================================
# 7. meta.json -- counts, versions, labels, definitions
# ==============================================================================
meta <- list(
  generated = format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"),
  counts = list(outcomes = nrow(metric_lookup),
                studies = max(manifest_strength$n_studies, manifest_size$n_studies),
                participants = manifest_strength$n_participants),
  versions = list(
    strength = list(analysis = manifest_strength$analysis_version, brms = manifest_strength$brms_version,
                    r = manifest_strength$r_version, n_outcomes = manifest_strength$n_outcomes,
                    n_studies = manifest_strength$n_studies, n_participants = manifest_strength$n_participants),
    size = list(analysis = manifest_size$analysis_version, brms = manifest_size$brms_version,
                r = manifest_size$r_version, n_outcomes = manifest_size$n_outcomes,
                n_studies = manifest_size$n_studies, n_participants = manifest_size$n_participants)),
  domains = domain_order[domain_order %in% metric_lookup$domain],
  labels = list(
    sex  = as.list(c(F = "Female", M = "Male")),
    age  = as.list(c("Young Adult" = "Young Adults (18 – 35)", "Middle-aged" = "Middle-Aged Adults (36 – 59)",
             "Older Adult" = "Older Adults (60+)")),
    freq = as.list(c("2" = "2 days", "3" = "3 days", "4" = "4 days")),
    rx   = as.list(c(Combined = "Combined (Resistance + Endurance Training)",
             High = "High Resistance Concentric-Eccentric Training",
             Low = "Low-Resistance High-Velocity Training", Mixed = "Mixed (High and Low)"))),
  thresholds = list(
    list(key = "swc02", name = "SWC 0.2", video = "media/swc.mp4",
         def = "Smallest worthwhile change — a small shift beyond normal person-to-person variation."),
    list(key = "swc05", name = "SWC 0.5", video = "media/swc.mp4",
         def = "A moderate worthwhile change — half a between-person SD."),
    list(key = "mcid", name = "MCID", video = "media/mcid.mp4",
         def = "Minimal clinically important difference — a change a patient would likely notice."),
    list(key = "mdc95", name = "MDC 95", video = "media/mdc.mp4",
         def = "*Minimal detectable change is the smallest change that is 95% likely to exceed measurement error.")),
  mdc_1rm_note = "For 1RM strength outcomes, MDC 95 is defined as the difference in strength between two repeated baseline tests (test–retest), rather than as equipment measurement error."
)


# ---- Video transcripts (7-Media/*.vtt.txt) ----------------------------------------
# Each cue has a "[Visual] ..." line (audio description) and the on-screen /
# narrated text. They are split into a captions track (text only, shown on the
# video), a descriptions track (for screen readers), and a transcript in meta.
transcript_src <- c(swc = "swc_1rm.vtt.txt", mcid = "mcid_muscle_architecture.vtt.txt", mdc = "mdc_dexa.vtt.txt")
parse_vtt <- function(path) {
  if (!file.exists(path)) stop("Missing transcript: ", path, call. = FALSE)
  blocks <- strsplit(paste(readLines(path, warn = FALSE, encoding = "UTF-8"), collapse = "\n"), "\n\\s*\n")[[1]]
  cues <- lapply(blocks, function(b) {
    l <- trimws(strsplit(b, "\n")[[1]]); i <- grep("-->", l, fixed = TRUE)
    if (!length(i)) return(NULL)
    t <- trimws(strsplit(l[i], "-->", fixed = TRUE)[[1]])
    body <- l[-seq_len(i)]; body <- body[nzchar(body)]
    vis <- grepl("^\\[Visual\\]", body)
    list(start = t[1], end = t[2], visual = trimws(sub("^\\[Visual\\]", "", body[vis])),
         text = paste(body[!vis], collapse = " "))
  })
  Filter(Negate(is.null), cues)
}
transcripts <- lapply(transcript_src, function(f) parse_vtt(file.path(root, "7-Media", f)))
meta$media <- lapply(transcripts, function(cues)
  lapply(cues, function(c) list(start = c$start, end = c$end, text = c$text,
                                visual = paste(c$visual, collapse = " "))))

# ==============================================================================
# De-identification checks -- stop before writing anything if one fails
# ==============================================================================
forbidden_cols <- c("study_acronym", "uid", "laboratory", "age_years", "bmi", "duration_weeks")
check <- function(ok, msg) if (!isTRUE(ok)) stop("De-identification check failed: ", msg, call. = FALSE)

check(!any(forbidden_cols %in% names(participants)), "a forbidden column is in participants")
check(!any(forbidden_cols[-3] %in% names(lab_out)), "a forbidden column is in lab_mdc")
check(all(grepl("^Study [0-9]+$", participants$study)), "a participant study label is not 'Study N'")
check(all(grepl("^Study [0-9]+$", lab_out$study)), "a lab label is not 'Study N'")
check(all(grepl("^Study [0-9]+$", names(summaries_out))), "a summary key is not 'Study N'")
check(all(grepl("^P[0-9]{5}$", participants$pid)), "a participant ID is not a row code")

# No original study acronym anywhere in the participant or lab files, as a whole word.
acronym_rx <- paste0("\\b(", paste(names(study_number), collapse = "|"), ")\\b")
check(!any(grepl(acronym_rx, unlist(lapply(participants, as.character)))), "a study acronym appears in participants")
check(!any(grepl(acronym_rx, unlist(lapply(lab_out, as.character)))), "a study acronym appears in lab_mdc")

# ==============================================================================
# Write
# ==============================================================================
cat("Writing", out_dir, "\n")
write_out(outcomes, "outcomes.json")
write_out(as.list(participants), "participants.json")   # columnar
write_out(lab_out, "lab_mdc.json")
write_out(attain_out, "percent_attaining.json")
write_out(density_out, "posterior_density.json")
write_out(summaries_out, "study_summaries.json")
write_out(meta, "meta.json")

# Final sweep over the written text: no acronym from the key in any data file
# other than the free-text summaries (checked separately below).
for (f in setdiff(list.files(out_dir, pattern = "\\.json$"), "study_summaries.json")) {
  txt <- paste(readLines(file.path(out_dir, f), warn = FALSE), collapse = "\n")
  check(!grepl(acronym_rx, txt, perl = TRUE), paste("a study acronym appears in", f))
}
sum_txt <- paste(readLines(file.path(out_dir, "study_summaries.json"), warn = FALSE), collapse = "\n")
hits <- regmatches(sum_txt, gregexpr(acronym_rx, sum_txt, perl = TRUE))[[1]]
if (length(hits)) warning("Study acronym(s) found in summary text: ", paste(unique(hits), collapse = ", "),
                          " -- check they are ordinary words, not study IDs.", call. = FALSE)

# ---- Media and guide -----------------------------------------------------------------
# Interpretation clips (7-Media/) get short, stable names the site refers to.
media_dir <- file.path(root, "8-web", "public", "media")
dir.create(media_dir, showWarnings = FALSE)
media <- c(swc = "SWC_example_video.mp4", mcid = "MCID_example_video.mp4", mdc = "MDC_video.mp4")
for (k in names(media)) {
  src <- file.path(root, "7-Media", media[[k]])
  if (!file.exists(src)) stop("Missing video: ", src, call. = FALSE)
  file.copy(src, file.path(media_dir, paste0(k, ".mp4")), overwrite = TRUE)
  cues <- transcripts[[k]]
  write_vtt <- function(field, suffix) {
    lines <- c("WEBVTT", "", unlist(lapply(seq_along(cues), function(i)
      c(i, paste(cues[[i]]$start, "-->", cues[[i]]$end), paste(cues[[i]][[field]], collapse = " "), ""))))
    writeLines(enc2utf8(lines), file.path(media_dir, paste0(k, suffix)), useBytes = TRUE)
  }
  write_vtt("text", ".vtt")
  write_vtt("visual", ".descriptions.vtt")
}
invisible(file.copy(file.path(root, "5-shiny", "threshold_dashboard", "www", "REPS-S_User_Guide.pdf"),
          file.path(root, "8-web", "public", "REPS-S_User_Guide.pdf"), overwrite = TRUE))
cat("  copied 3 videos (+ captions and description tracks) and the user guide\n")

cat(sprintf("Done: %d outcomes, %d participant rows, %d studies.\n",
            length(outcomes), nrow(participants), n_distinct(participants$study)))
