# Reference values for the JS parity test (src/lib/thresholds.test.js).
# Applies app_v7.R's band_of() / sex_summary() / verdict_for() logic to the
# exported data, so the test checks the JS port against R, not against itself.
# Run from the project root after export_web_data.R:
#   Rscript 8-web/scripts/make_parity_fixture.R

suppressPackageStartupMessages({ library(dplyr); library(jsonlite) })
w <- "8-web/public/data"
outcomes <- fromJSON(file.path(w, "outcomes.json"), simplifyVector = FALSE)
p <- as_tibble(fromJSON(file.path(w, "participants.json")))

g <- function(t) if (is.null(t) || is.null(t$est)) Inf else t$est
nz <- function(t) if (is.null(t) || is.null(t$est)) NA_real_ else t$est

ref <- lapply(outcomes, function(o) {
  t <- o$thresholds
  mdc <- g(t$mdc95); mcid <- g(t$mcid); s05 <- g(t$swc05); s02 <- g(t$swc02)
  d <- p %>% filter(outcome == o$id) %>%
    mutate(band = case_when(pct >= mdc ~ "≥ MDC 95", pct <= -mdc ~ "≤ −MDC 95", pct >= mcid ~ "≥ MCID",
                            pct >= s05 ~ "≥ SWC 0.5", pct >= s02 ~ "≥ SWC 0.2", TRUE ~ "Within noise"))
  mc <- nz(t$mcid); md <- nz(t$mdc95)
  sexes <- d %>% filter(!is.na(sex)) %>% group_by(sex) %>%
    summarise(n = n(), mean = mean(pct), sd = sd(pct), median = median(pct),
              se = sd / sqrt(n), lo = mean - qt(0.975, pmax(n - 1, 1)) * se, hi = mean + qt(0.975, pmax(n - 1, 1)) * se,
              pctMcid = if (is.na(mc)) NA_real_ else mean(pct >= mc) * 100,
              pctMdc = if (is.na(md)) NA_real_ else mean(pct >= md) * 100, .groups = "drop") %>%
    select(-se)
  # Box-plot statistics exactly as ggplot2 draws them (geom_boxplot defaults).
  bx <- ggplot2::layer_data(ggplot2::ggplot(d, ggplot2::aes(sex, pct)) + ggplot2::geom_boxplot())
  box <- setNames(lapply(seq_len(nrow(bx)), function(i)
    list(q1 = bx$lower[i], median = bx$middle[i], q3 = bx$upper[i], lower = bx$ymin[i], upper = bx$ymax[i],
         outliers = length(bx$outliers[[i]]))), sort(unique(d$sex)))
  list(id = o$id, bands = as.list(table(d$band)), box = box,
       sex = setNames(lapply(seq_len(nrow(sexes)), function(i) as.list(sexes[i, -1])), sexes$sex))
})
write_json(list(outcomes = ref, qt = lapply(c(1, 2, 5, 10, 30, 200), function(df) list(df = df, q = qt(0.975, df)))),
           "8-web/tests/parity.json", auto_unbox = TRUE, digits = NA, na = "null")
cat("Wrote 8-web/tests/parity.json\n")
