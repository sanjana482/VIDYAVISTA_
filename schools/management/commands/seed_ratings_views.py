"""
Django management command to bulk-populate randomized ratings, review counts,
and view boosts for schools in VidyaVista, segmented by annual fee tier and
filtered by state (or across all states).

Fee Tiers (customizable via CLI flags):
  - Affordable (fee <= affordable_max)            -> Rating: 4.0 to 5.0
  - Average    (affordable_max < fee <= avg_max)  -> Rating: 2.0 to 3.9
  - Elite      (fee > avg_max)                    -> Rating: 1.5 to 2.8 (below 2.9)

Usage examples:
  1) Preview only (no DB write) for Maharashtra:
     python manage.py seed_ratings_views --state "Maharashtra" --dry-run

  2) Apply to a single state:
     python manage.py seed_ratings_views --state "Maharashtra"

  3) Apply to multiple states at once:
     python manage.py seed_ratings_views --state "Maharashtra" "Rajasthan" "Karnataka"

  4) Apply to ALL states in the database:
     python manage.py seed_ratings_views --all

  5) Custom fee thresholds (in INR):
     python manage.py seed_ratings_views --state "Rajasthan" --affordable-max 200000 --average-max 500000
"""

import random
from decimal import Decimal
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from schools.models import School


class Command(BaseCommand):
    help = (
        "Bulk-assign random ratings, review counts, and view counts state-wise "
        "based on school fee tiers (Affordable / Average / Elite)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--state",
            nargs="+",
            type=str,
            help='One or more state names (case-insensitive), e.g. --state "Maharashtra" "Rajasthan"',
        )
        parser.add_argument(
            "--all",
            action="store_true",
            help="Update active schools across ALL states in the database.",
        )
        parser.add_argument(
            "--affordable-max",
            type=int,
            default=150000,
            help="Max annual fee (INR) for Affordable tier (default: 150000 -> Rating 4.0–5.0).",
        )
        parser.add_argument(
            "--average-max",
            type=int,
            default=400000,
            help="Max annual fee (INR) for Average tier (default: 400000 -> Rating 2.0–3.9; above this is Elite < 2.9).",
        )
        parser.add_argument(
            "--only-empty",
            action="store_true",
            help="Only update schools that currently have 0 reviews and 0 views.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Preview tier counts and sample updates without saving to the database.",
        )

    def _get_effective_fee(self, school) -> int:
        """Returns the best available annual fee for tier classification."""
        for attr in ("fee", "feeMin", "feeMax"):
            val = getattr(school, attr, None)
            if val is not None:
                try:
                    num = int(val)
                    if num > 0:
                        return num
                except (TypeError, ValueError):
                    continue
        return 0

    def _generate_tier_values(self, fee: int, affordable_max: int, average_max: int):
        """
        Generates random (tier_name, rating, reviews_boost, views_boost)
        strictly matching the requested fee-to-rating rules.
        """
        # Schools with 0 / unlisted fee are grouped into Affordable by default
        if fee <= affordable_max:
            tier = "affordable"
            rating = round(random.uniform(4.0, 5.0), 1)
            reviews_boost = random.randint(25, 120)
            views_boost = random.randint(800, 4500)
        elif fee <= average_max:
            tier = "average"
            rating = round(random.uniform(2.0, 3.9), 1)
            reviews_boost = random.randint(10, 55)
            views_boost = random.randint(300, 1800)
        else:
            tier = "elite"
            # Strictly below 2.9 (1.5 to 2.8)
            rating = round(random.uniform(1.5, 2.8), 1)
            reviews_boost = random.randint(5, 30)
            views_boost = random.randint(150, 900)

        return tier, rating, reviews_boost, views_boost

    def handle(self, *args, **options):
        states = options.get("state")
        apply_all = options.get("all")
        affordable_max = options["affordable_max"]
        average_max = options["average_max"]
        only_empty = options["only_empty"]
        dry_run = options["dry_run"]

        if not states and not apply_all:
            raise CommandError(
                'Please specify --state "<State Name>" or pass --all to update every state.'
            )

        if affordable_max >= average_max:
            raise CommandError("--affordable-max must be smaller than --average-max.")

        # Detect which fields actually exist on the School model so updates never fail
        model_field_names = {f.name for f in School._meta.get_fields() if hasattr(f, "name")}
        has_is_active = "isActive" in model_field_names
        has_rating = "rating" in model_field_names
        has_reviews = "reviews" in model_field_names
        has_manual_rating = "manual_rating" in model_field_names
        has_manual_reviews = "manual_reviews_boost" in model_field_names
        has_manual_views = "manual_views_boost" in model_field_names
        has_views = "views" in model_field_names

        # Build base queryset
        qs = School.objects.all()
        if has_is_active:
            qs = qs.filter(isActive=True)

        if states:
            from django.db.models import Q

            state_q = Q()
            for st in states:
                cleaned = st.strip()
                if cleaned:
                    state_q |= Q(state__iexact=cleaned)
            qs = qs.filter(state_q)

        schools = list(qs)
        if not schools:
            self.stdout.write(self.style.WARNING("No matching schools found for the given filter."))
            return

        fields_to_update = set()
        updated_schools = []
        tier_counts = {"affordable": 0, "average": 0, "elite": 0}
        skipped = 0

        for school in schools:
            if only_empty:
                cur_rev = int(getattr(school, "reviews", 0) or 0)
                cur_views = int(getattr(school, "views", 0) or 0) + int(
                    getattr(school, "manual_views_boost", 0) or 0
                )
                if cur_rev > 0 or cur_views > 0:
                    skipped += 1
                    continue

            fee = self._get_effective_fee(school)
            tier, rating_val, reviews_boost, views_boost = self._generate_tier_values(
                fee, affordable_max, average_max
            )
            tier_counts[tier] += 1

            # Update rating fields (both manual_rating and rating so admin & API stay in sync)
            if has_manual_rating:
                setattr(school, "manual_rating", Decimal(str(rating_val)))
                fields_to_update.add("manual_rating")
            if has_rating:
                setattr(school, "rating", rating_val)
                fields_to_update.add("rating")

            # Update review boost & total reviews count
            if has_manual_reviews:
                setattr(school, "manual_reviews_boost", reviews_boost)
                fields_to_update.add("manual_reviews_boost")
            if has_reviews:
                setattr(school, "reviews", reviews_boost)
                fields_to_update.add("reviews")

            # Update view boost (prefer manual_views_boost so real user views stay untouched)
            if has_manual_views:
                setattr(school, "manual_views_boost", views_boost)
                fields_to_update.add("manual_views_boost")
            elif has_views:
                setattr(school, "views", views_boost)
                fields_to_update.add("views")

            updated_schools.append(school)

        scope_label = "ALL STATES" if apply_all else ", ".join(states)
        self.stdout.write(f"\nScope: {scope_label}")
        self.stdout.write(
            f"Fee Tiers -> Affordable: <= ₹{affordable_max:,} (4.0–5.0) | "
            f"Average: ₹{affordable_max + 1:,}–₹{average_max:,} (2.0–3.9) | "
            f"Elite: > ₹{average_max:,} (1.5–2.8)"
        )
        self.stdout.write(
            f"Matched: {len(updated_schools)} schools "
            f"(Affordable: {tier_counts['affordable']}, "
            f"Average: {tier_counts['average']}, "
            f"Elite: {tier_counts['elite']}, Skipped: {skipped})"
        )

        # Print 5 sample schools so you can verify before/after
        self.stdout.write("\nSample preview (first 5 schools):")
        for sample in updated_schools[:5]:
            sample_fee = self._get_effective_fee(sample)
            sample_rating = getattr(sample, "rating", getattr(sample, "manual_rating", "-"))
            sample_rev = getattr(sample, "reviews", getattr(sample, "manual_reviews_boost", "-"))
            sample_views = getattr(sample, "manual_views_boost", getattr(sample, "views", "-"))
            self.stdout.write(
                f"  - {sample.name} ({sample.state}) | Fee: ₹{sample_fee:,} | "
                f"Rating: {sample_rating} | Reviews: {sample_rev} | Views Boost: {sample_views}"
            )

        if dry_run:
            self.stdout.write(
                self.style.WARNING("\n[DRY RUN] No changes were saved to the database.")
            )
            return

        if not updated_schools or not fields_to_update:
            self.stdout.write(self.style.WARNING("Nothing to update."))
            return

        try:
            with transaction.atomic():
                School.objects.bulk_update(
                    updated_schools,
                    list(fields_to_update),
                    batch_size=500,
                )
            self.stdout.write(
                self.style.SUCCESS(
                    f"\nSuccessfully updated {len(updated_schools)} schools in the database!"
                )
            )
        except Exception as exc:
            raise CommandError(f"Database bulk update failed: {exc}")