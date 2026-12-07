"""Generate publication-ready charts from the November 15 cleaning checkpoint.

The script uses candidate page rows exactly as retained in the checkpoint. It
does not infer distinct awards, verify pension rates, drop event statuses, or
replace missing amounts with zero. Certificate issue dates determine the
legacy seven-period display; commencement dates and governing law are not used
as substitutes. The pre-1836 and unresolved-date groups remain in every
period-level summary and view.

Outputs:
    outputs/publication_charts/*.png
    outputs/publication_charts/*.csv
    output/pdf/widow_pension_publication_charts.pdf
"""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import tempfile
from textwrap import fill

os.environ.setdefault(
    "MPLCONFIGDIR", str(Path(tempfile.gettempdir()) / "smithsonian_matplotlib")
)

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.ticker import FuncFormatter, PercentFormatter
import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT = (
    ROOT
    / "search_results"
    / "widow_pension_cleaning_checkpoint_20261115_100002.csv"
)
DEFAULT_OUTPUT_DIR = ROOT / "outputs" / "publication_charts"
DEFAULT_PDF = ROOT / "output" / "pdf" / "widow_pension_publication_charts.pdf"

PERIOD_STARTS = pd.to_datetime(
    [
        "1836-07-04",
        "1838-07-07",
        "1843-03-03",
        "1844-06-17",
        "1848-02-02",
        "1848-07-29",
        "1853-02-03",
    ]
)

PERIOD_KEYS = [
    "Before 1836-07-04",
    "1836-07-04 to 1838-07-06",
    "1838-07-07 to 1843-03-02",
    "1843-03-03 to 1844-06-16",
    "1844-06-17 to 1848-02-01",
    "1848-02-02 to 1848-07-28",
    "1848-07-29 to 1853-02-02",
    "1853-02-03 onward",
    "Certificate date unresolved",
]

PERIOD_LABELS = {
    "Before 1836-07-04": "Before Jul. 4, 1836",
    "1836-07-04 to 1838-07-06": "Jul. 1836 to Jul. 1838",
    "1838-07-07 to 1843-03-02": "Jul. 1838 to Mar. 1843",
    "1843-03-03 to 1844-06-16": "Mar. 1843 to Jun. 1844",
    "1844-06-17 to 1848-02-01": "Jun. 1844 to Feb. 1848",
    "1848-02-02 to 1848-07-28": "Feb. 1848 to Jul. 1848",
    "1848-07-29 to 1853-02-02": "Jul. 1848 to Feb. 1853",
    "1853-02-03 onward": "Feb. 1853 onward",
    "Certificate date unresolved": "Certificate date unresolved",
}

DURATION_KEYS = [
    "under_6_months",
    "6_to_under_12_months",
    "12_to_under_24_months",
    "24_months_or_more",
    "duration_unresolved",
]

DURATION_LABELS = {
    "under_6_months": "Under 6 months",
    "6_to_under_12_months": "6 to under 12 months",
    "12_to_under_24_months": "12 to under 24 months",
    "24_months_or_more": "24 months or more",
    "duration_unresolved": "Duration unresolved",
}

SELECTED_PERIODS = [
    "1836-07-04 to 1838-07-06",
    "1848-07-29 to 1853-02-02",
    "1853-02-03 onward",
]

COLORS = {
    "navy": "#19324D",
    "blue": "#3B6EA8",
    "teal": "#2A9D8F",
    "gold": "#E9C46A",
    "rust": "#C65D47",
    "ink": "#18212B",
    "gray": "#7A8793",
    "light": "#E8EDF1",
    "paper": "#FAFAF7",
}

DOLLARS = FuncFormatter(lambda value, _pos: f"${value:,.0f}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--pdf", type=Path, default=DEFAULT_PDF)
    return parser.parse_args()


def assign_period(dates: pd.Series) -> pd.Series:
    """Recompute the seven-period display from certificate issue dates."""
    result = pd.Series(
        "Certificate date unresolved", index=dates.index, dtype="string"
    )
    before = dates.notna() & dates.lt(PERIOD_STARTS[0])
    result.loc[before] = "Before 1836-07-04"

    labels = PERIOD_KEYS[1:-1]
    for index, start in enumerate(PERIOD_STARTS):
        if index + 1 < len(PERIOD_STARTS):
            mask = dates.ge(start) & dates.lt(PERIOD_STARTS[index + 1])
        else:
            mask = dates.ge(start)
        result.loc[mask] = labels[index]
    return result


def load_checkpoint(path: Path) -> pd.DataFrame:
    if not path.exists():
        raise FileNotFoundError(f"Required checkpoint not found: {path}")
    data = pd.read_csv(path, low_memory=False)
    if data.shape != (40058, 70):
        raise ValueError(
            "Expected the November 15 checkpoint with shape (40058, 70); "
            f"found {data.shape}."
        )
    required = {
        "event_id",
        "file_id",
        "annual_amount_numeric",
        "certificate_issue_date",
        "certificate_period_display",
        "service_duration_group",
        "widow_id",
        "event_status",
    }
    missing = required.difference(data.columns)
    if missing:
        raise ValueError(f"Checkpoint is missing required columns: {sorted(missing)}")

    data["annual_amount_numeric"] = pd.to_numeric(
        data["annual_amount_numeric"], errors="coerce"
    )
    data["certificate_issue_date_parsed"] = pd.to_datetime(
        data["certificate_issue_date"], errors="coerce"
    )
    data["period_recomputed"] = assign_period(
        data["certificate_issue_date_parsed"]
    )

    mismatch = data["period_recomputed"].ne(
        data["certificate_period_display"].astype("string")
    )
    if mismatch.any():
        raise AssertionError(
            f"Recomputed certificate periods disagree for {int(mismatch.sum())} rows."
        )
    return data


def build_summaries(
    data: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    amounts = data["annual_amount_numeric"]
    numeric = amounts.dropna()
    widow_groups = data.dropna(subset=["widow_id"]).groupby("widow_id")
    widow_amount_counts = widow_groups["annual_amount_numeric"].count()
    widow_distinct_counts = widow_groups["annual_amount_numeric"].nunique()

    overall = pd.DataFrame(
        [
            {
                "input_file": str(DEFAULT_INPUT.relative_to(ROOT)),
                "candidate_page_records": len(data),
                "columns": len(data.columns) - 2,
                "distinct_pension_files": data["file_id"].nunique(),
                "numeric_amount_candidates": numeric.size,
                "missing_amounts": amounts.isna().sum(),
                "zero_amounts": amounts.eq(0).sum(),
                "negative_amounts": amounts.lt(0).sum(),
                "usable_certificate_dates": data[
                    "certificate_issue_date_parsed"
                ].notna().sum(),
                "unresolved_certificate_dates": data[
                    "certificate_issue_date_parsed"
                ].isna().sum(),
                "numeric_amount_and_usable_date": (
                    amounts.notna()
                    & data["certificate_issue_date_parsed"].notna()
                ).sum(),
                "provisional_widow_ids": data["widow_id"].nunique(),
                "widow_groups_with_numeric_amounts": widow_amount_counts.gt(0).sum(),
                "widow_groups_with_multiple_distinct_amounts": widow_distinct_counts.gt(
                    1
                ).sum(),
                "mean": numeric.mean(),
                "median": numeric.median(),
                "minimum": numeric.min(),
                "maximum": numeric.max(),
                "p99": numeric.quantile(0.99),
            }
        ]
    )

    global_p99 = float(overall.loc[0, "p99"])
    period_rows = []
    for period in PERIOD_KEYS:
        group = data.loc[data["period_recomputed"].eq(period)]
        values = group["annual_amount_numeric"].dropna()
        period_rows.append(
            {
                "certificate_period": period,
                "candidate_page_records": len(group),
                "distinct_pension_files": group["file_id"].nunique(),
                "numeric_amount_candidates": len(values),
                "missing_amounts": group["annual_amount_numeric"].isna().sum(),
                "numeric_availability_pct": 100 * len(values) / len(group),
                "zero_amounts": values.eq(0).sum(),
                "mean": values.mean(),
                "median": values.median(),
                "minimum": values.min(),
                "q1": values.quantile(0.25),
                "q3": values.quantile(0.75),
                "p90": values.quantile(0.90),
                "p95": values.quantile(0.95),
                "p99": values.quantile(0.99),
                "maximum": values.max(),
                "above_global_p99": values.gt(global_p99).sum(),
            }
        )
    period_summary = pd.DataFrame(period_rows)

    duration_rows = []
    for period in PERIOD_KEYS:
        for duration in DURATION_KEYS:
            group = data.loc[
                data["period_recomputed"].eq(period)
                & data["service_duration_group"].eq(duration)
            ]
            values = group["annual_amount_numeric"].dropna()
            duration_rows.append(
                {
                    "certificate_period": period,
                    "service_duration_group": duration,
                    "candidate_page_records": len(group),
                    "numeric_amount_candidates": len(values),
                    "missing_amounts": group["annual_amount_numeric"].isna().sum(),
                    "mean": values.mean(),
                    "median": values.median(),
                    "minimum": values.min(),
                    "maximum": values.max(),
                }
            )
    duration_summary = pd.DataFrame(duration_rows)
    return overall, period_summary, duration_summary


def style_axes(ax: plt.Axes) -> None:
    ax.set_facecolor(COLORS["paper"])
    ax.spines[["top", "right", "left"]].set_visible(False)
    ax.grid(axis="x", color=COLORS["light"], linewidth=0.8)
    ax.set_axisbelow(True)
    ax.tick_params(colors=COLORS["ink"], labelsize=9)


def add_header(fig: plt.Figure, title: str, subtitle: str) -> None:
    fig.suptitle(
        title,
        x=0.06,
        y=0.965,
        ha="left",
        fontsize=18,
        fontweight="bold",
        color=COLORS["navy"],
    )
    fig.text(
        0.06,
        0.92,
        fill(subtitle, 125),
        ha="left",
        va="top",
        fontsize=9.5,
        color=COLORS["ink"],
        linespacing=1.35,
    )


def add_footer(fig: plt.Figure, text: str) -> None:
    fig.text(
        0.06,
        0.025,
        fill(text, 150),
        ha="left",
        va="bottom",
        fontsize=7.5,
        color=COLORS["gray"],
        linespacing=1.25,
    )


def chart_mean_median(period_summary: pd.DataFrame) -> plt.Figure:
    source = period_summary.iloc[::-1].reset_index(drop=True)
    y = np.arange(len(source))
    height = 0.34

    fig, ax = plt.subplots(figsize=(11, 8.5), facecolor=COLORS["paper"])
    fig.subplots_adjust(left=0.31, right=0.95, top=0.82, bottom=0.13)
    add_header(
        fig,
        "Extracted annual-rate candidates: mean and median by certificate period",
        "Means are more responsive to high candidates; medians describe the center. "
        "All nine period groups are retained, including records before 1836 and records with unresolved certificate dates.",
    )

    ax.barh(
        y + height / 2,
        source["mean"],
        height=height,
        color=COLORS["blue"],
        label="Mean",
    )
    ax.barh(
        y - height / 2,
        source["median"],
        height=height,
        color=COLORS["gold"],
        label="Median",
    )
    for index, row in source.iterrows():
        ax.text(
            row["mean"] + 1.8,
            index + height / 2,
            f"${row['mean']:,.2f}",
            va="center",
            fontsize=8,
            color=COLORS["blue"],
        )
        ax.text(
            row["median"] + 1.8,
            index - height / 2,
            f"${row['median']:,.2f}",
            va="center",
            fontsize=8,
            color=COLORS["ink"],
        )

    labels = [
        f"{PERIOD_LABELS[row.certificate_period]}\n(n={int(row.numeric_amount_candidates):,} numeric)"
        for row in source.itertuples()
    ]
    ax.set_yticks(y, labels)
    ax.xaxis.set_major_formatter(DOLLARS)
    ax.set_xlabel("Extracted annual-rate candidate (historical dollars)", fontsize=9)
    ax.legend(frameon=False, ncol=2, loc="lower right")
    style_axes(ax)
    add_footer(
        fig,
        "Unit: candidate pages, not verified awards or payments. Missing amounts are excluded from mean and median calculations and are not treated as zero. Zeros and extremes remain included. Certificate issue date, not commencement date or governing law, defines the displayed period.",
    )
    return fig


def chart_availability(period_summary: pd.DataFrame) -> plt.Figure:
    source = period_summary.iloc[::-1].reset_index(drop=True)
    y = np.arange(len(source))
    numeric = source["numeric_amount_candidates"].to_numpy()
    missing = source["missing_amounts"].to_numpy()
    totals = source["candidate_page_records"].to_numpy()

    fig, ax = plt.subplots(figsize=(11, 8.5), facecolor=COLORS["paper"])
    fig.subplots_adjust(left=0.31, right=0.95, top=0.82, bottom=0.13)
    add_header(
        fig,
        "Numeric-amount availability by certificate period",
        "The chart shows the evidence base behind period comparisons. Missing annual-rate candidates remain visible and are not treated as zero.",
    )

    ax.barh(y, 100 * numeric / totals, color=COLORS["teal"], label="Numeric amount")
    ax.barh(
        y,
        100 * missing / totals,
        left=100 * numeric / totals,
        color=COLORS["light"],
        edgecolor="#CDD5DC",
        linewidth=0.5,
        label="Missing amount",
    )
    for index, row in source.iterrows():
        pct = row["numeric_availability_pct"]
        ax.text(
            min(pct + 1.2, 93),
            index,
            f"{pct:.1f}%  ({int(row['numeric_amount_candidates']):,} of {int(row['candidate_page_records']):,})",
            va="center",
            fontsize=8,
            color=COLORS["ink"],
        )

    labels = [PERIOD_LABELS[value] for value in source["certificate_period"]]
    ax.set_yticks(y, labels)
    ax.set_xlim(0, 100)
    ax.xaxis.set_major_formatter(PercentFormatter(100))
    ax.set_xlabel("Share of candidate page records", fontsize=9)
    ax.legend(frameon=False, ncol=2, loc="lower right")
    style_axes(ax)
    add_footer(
        fig,
        "All 40,058 retained candidate page records and all event statuses are represented. Period assignment uses the certificate issue date field. The unresolved group contains records without a usable certificate issue date, including 4,887 records that still have numeric amount candidates.",
    )
    return fig


def chart_duration(duration_summary: pd.DataFrame) -> plt.Figure:
    resolved_durations = DURATION_KEYS[:-1]
    fig, axes = plt.subplots(
        1, 3, figsize=(11, 8.5), sharey=True, facecolor=COLORS["paper"]
    )
    fig.subplots_adjust(left=0.19, right=0.97, top=0.79, bottom=0.18, wspace=0.18)
    add_header(
        fig,
        "Extracted candidates by service-duration group within selected periods",
        "Three periods span the beginning, middle, and open-ended final interval of the seven-period display. Means and medians use only records with both a numeric amount and a resolved duration group.",
    )

    for axis, period in zip(axes, SELECTED_PERIODS):
        source = (
            duration_summary.loc[
                duration_summary["certificate_period"].eq(period)
                & duration_summary["service_duration_group"].isin(resolved_durations)
            ]
            .set_index("service_duration_group")
            .reindex(resolved_durations)
        )
        y = np.arange(len(source))
        axis.plot(
            source["mean"],
            y,
            marker="o",
            markersize=7,
            linewidth=2,
            color=COLORS["blue"],
            label="Mean",
        )
        axis.plot(
            source["median"],
            y,
            marker="D",
            markersize=6,
            linewidth=2,
            color=COLORS["gold"],
            label="Median",
        )
        for index, row in enumerate(source.itertuples()):
            axis.text(
                max(row.mean, row.median) + 4,
                index,
                f"n={int(row.numeric_amount_candidates):,}",
                va="center",
                fontsize=7.5,
                color=COLORS["gray"],
            )
        axis.set_title(PERIOD_LABELS[period], fontsize=10, color=COLORS["navy"], pad=10)
        axis.xaxis.set_major_formatter(DOLLARS)
        axis.set_xlim(left=0)
        axis.set_xlabel("Annual-rate candidate", fontsize=8)
        axis.invert_yaxis()
        style_axes(axis)

    axes[0].set_yticks(
        np.arange(len(resolved_durations)),
        [DURATION_LABELS[value] for value in resolved_durations],
    )
    handles, labels = axes[0].get_legend_handles_labels()
    fig.legend(
        handles,
        labels,
        frameon=False,
        ncol=2,
        loc="lower center",
        bbox_to_anchor=(0.60, 0.105),
    )
    add_footer(
        fig,
        "Selected view only: four other 1836+ periods, the pre-1836 group, the unresolved-date group, and records with unresolved duration are omitted from this figure for legibility. They remain in period_duration_summary.csv. Groups combine ranks; differences are descriptive, not causal.",
    )
    return fig


def chart_distribution(
    data: pd.DataFrame, overall: pd.DataFrame, period_summary: pd.DataFrame
) -> plt.Figure:
    global_p99 = float(overall.loc[0, "p99"])
    maximum = float(overall.loc[0, "maximum"])
    rng = np.random.default_rng(20261115)

    fig, axes = plt.subplots(
        1, 2, figsize=(11, 8.5), sharey=True, facecolor=COLORS["paper"]
    )
    fig.subplots_adjust(left=0.25, right=0.97, top=0.79, bottom=0.17, wspace=0.13)
    add_header(
        fig,
        "Distribution of extracted annual-rate candidates by certificate period",
        f"Each point is a retained numeric candidate page. The full-range view reaches ${maximum:,.0f}; the detail view ends at the recomputed global 99th percentile of ${global_p99:,.0f}.",
    )

    for period_index, period in enumerate(PERIOD_KEYS):
        values = data.loc[
            data["period_recomputed"].eq(period)
            & data["annual_amount_numeric"].notna(),
            "annual_amount_numeric",
        ].to_numpy(dtype=float)
        jitter = rng.uniform(-0.23, 0.23, len(values))
        axes[0].scatter(
            values,
            period_index + jitter,
            s=7,
            alpha=0.20,
            color=COLORS["blue"],
            linewidths=0,
            rasterized=True,
        )
        detail = values[values <= global_p99]
        detail_jitter = rng.uniform(-0.23, 0.23, len(detail))
        axes[1].scatter(
            detail,
            period_index + detail_jitter,
            s=7,
            alpha=0.20,
            color=COLORS["teal"],
            linewidths=0,
            rasterized=True,
        )
        median = float(np.median(values))
        axes[0].scatter(
            [median], [period_index], marker="D", s=34, color=COLORS["gold"], zorder=4
        )
        axes[1].scatter(
            [median], [period_index], marker="D", s=34, color=COLORS["gold"], zorder=4
        )

    labels = []
    for row in period_summary.itertuples():
        labels.append(
            f"{PERIOD_LABELS[row.certificate_period]}\n(n={int(row.numeric_amount_candidates):,})"
        )
    axes[0].set_yticks(np.arange(len(PERIOD_KEYS)), labels)
    axes[0].invert_yaxis()
    axes[0].set_xlim(-10, maximum * 1.03)
    axes[1].set_xlim(-4, global_p99)
    axes[0].set_title("Full range: all numeric candidates", fontsize=10, color=COLORS["navy"])
    axes[1].set_title(
        f"Detail: \\$0 to global p99 (\\${global_p99:,.0f})",
        fontsize=10,
        color=COLORS["navy"],
    )
    axes[0].set_xticks(np.arange(0, maximum + 1, 500))
    axes[1].set_xticks(np.arange(0, global_p99 + 1, 100))
    for axis in axes:
        axis.xaxis.set_major_formatter(DOLLARS)
        axis.set_xlabel("Extracted annual-rate candidate", fontsize=8)
        style_axes(axis)
    above = int(data["annual_amount_numeric"].gt(global_p99).sum())
    axes[1].text(
        0.98,
        0.02,
        f"{above:,} candidates above ${global_p99:,.0f}\nshown in the full-range panel only",
        transform=axes[1].transAxes,
        ha="right",
        va="bottom",
        fontsize=8,
        color=COLORS["rust"],
    )
    add_footer(
        fig,
        "Gold diamonds mark medians. Ordinary and extreme values have the same provisional status: extracted candidates, not verified rates or confirmed payments. The detail panel omits values above the display limit only; the full-range panel and source summary retain them. No anomaly table is generated here.",
    )
    return fig


def validate_outputs(
    data: pd.DataFrame,
    overall: pd.DataFrame,
    period_summary: pd.DataFrame,
    duration_summary: pd.DataFrame,
) -> pd.DataFrame:
    expected = {
        "candidate_page_records": 40058,
        "columns": 70,
        "distinct_pension_files": 20191,
        "numeric_amount_candidates": 15991,
        "missing_amounts": 24067,
        "zero_amounts": 42,
        "negative_amounts": 0,
        "usable_certificate_dates": 27718,
        "unresolved_certificate_dates": 12340,
        "numeric_amount_and_usable_date": 11104,
        "provisional_widow_ids": 15518,
        "widow_groups_with_numeric_amounts": 7703,
        "widow_groups_with_multiple_distinct_amounts": 858,
    }
    checks: list[dict[str, object]] = []
    for field, expected_value in expected.items():
        observed = int(overall.loc[0, field])
        checks.append(
            {
                "chart_or_table": "overall",
                "check": field,
                "observed": observed,
                "expected": expected_value,
                "status": "PASS" if observed == expected_value else "FAIL",
            }
        )

    check_specs = [
        (
            "period charts",
            "period candidate pages sum to checkpoint rows",
            int(period_summary["candidate_page_records"].sum()),
            len(data),
        ),
        (
            "period charts",
            "period numeric candidates sum to overall numeric candidates",
            int(period_summary["numeric_amount_candidates"].sum()),
            int(overall.loc[0, "numeric_amount_candidates"]),
        ),
        (
            "availability chart",
            "numeric plus missing equals period page records",
            int(
                (
                    period_summary["numeric_amount_candidates"]
                    + period_summary["missing_amounts"]
                    - period_summary["candidate_page_records"]
                ).abs().sum()
            ),
            0,
        ),
        (
            "duration chart",
            "duration summary candidate pages sum to checkpoint rows",
            int(duration_summary["candidate_page_records"].sum()),
            len(data),
        ),
        (
            "duration chart",
            "duration summary numeric candidates sum to overall numeric candidates",
            int(duration_summary["numeric_amount_candidates"].sum()),
            int(overall.loc[0, "numeric_amount_candidates"]),
        ),
        (
            "distribution chart",
            "full-range maximum equals overall maximum",
            float(period_summary["maximum"].max()),
            float(overall.loc[0, "maximum"]),
        ),
    ]
    for chart, check, observed, expected_value in check_specs:
        checks.append(
            {
                "chart_or_table": chart,
                "check": check,
                "observed": observed,
                "expected": expected_value,
                "status": "PASS" if observed == expected_value else "FAIL",
            }
        )

    validation = pd.DataFrame(checks)
    failures = validation.loc[validation["status"].eq("FAIL")]
    if not failures.empty:
        raise AssertionError(f"Validation failed:\n{failures.to_string(index=False)}")
    return validation


def save_figure(
    fig: plt.Figure, path: Path, pdf: PdfPages, *, dpi: int = 300
) -> None:
    fig.savefig(path, dpi=dpi, facecolor=fig.get_facecolor())
    pdf.savefig(fig, facecolor=fig.get_facecolor())
    plt.close(fig)


def main() -> None:
    args = parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    args.pdf.parent.mkdir(parents=True, exist_ok=True)

    data = load_checkpoint(args.input)
    overall, period_summary, duration_summary = build_summaries(data)
    validation = validate_outputs(data, overall, period_summary, duration_summary)

    overall.to_csv(args.output_dir / "overall_statistics.csv", index=False)
    period_summary.to_csv(args.output_dir / "period_summary.csv", index=False)
    duration_summary.to_csv(
        args.output_dir / "period_duration_summary.csv", index=False
    )
    validation.to_csv(args.output_dir / "chart_validation.csv", index=False)

    metadata = {
        "Title": "Smithsonian widow-pension extracted annual-rate candidate charts",
        "Author": "Smithsonian widow-pension research project",
        "Subject": "Exploratory descriptive charts from the November 15, 2026 cleaning checkpoint",
        "Keywords": "widow pensions, OCR, extracted candidates, exploratory analysis",
    }
    with PdfPages(args.pdf, metadata=metadata) as pdf:
        figures = [
            (
                chart_mean_median(period_summary),
                args.output_dir / "01_mean_median_by_period.png",
            ),
            (
                chart_availability(period_summary),
                args.output_dir / "02_amount_availability_by_period.png",
            ),
            (
                chart_duration(duration_summary),
                args.output_dir / "03_duration_groups_selected_periods.png",
            ),
            (
                chart_distribution(data, overall, period_summary),
                args.output_dir / "04_distribution_full_and_detail.png",
            ),
        ]
        for figure, path in figures:
            save_figure(figure, path, pdf)

    print(f"Input: {args.input}")
    print(f"Checkpoint: {len(data):,} rows x {len(data.columns) - 2} source columns")
    print(
        "Overall: "
        f"mean=${overall.loc[0, 'mean']:,.2f}; "
        f"median=${overall.loc[0, 'median']:,.2f}; "
        f"range=${overall.loc[0, 'minimum']:,.2f}-${overall.loc[0, 'maximum']:,.2f}; "
        f"p99=${overall.loc[0, 'p99']:,.2f}"
    )
    print(f"PNGs and tables: {args.output_dir}")
    print(f"Combined PDF: {args.pdf}")
    print(f"Validation checks passed: {len(validation)}")


if __name__ == "__main__":
    main()
