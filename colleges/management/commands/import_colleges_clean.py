from django.core.management.base import BaseCommand, CommandError
from colleges.importer import extract_json_records_from_file, import_colleges_clean_records


class Command(BaseCommand):
    help = "Idempotently import colleges_clean.json (or .zip) into VidyaVista Colleges tables."

    def add_arguments(self, parser):
        parser.add_argument("file_path", type=str, help="Path to colleges_clean.json or .zip")
        parser.add_argument("--batch-size", type=int, default=100)
        parser.add_argument("--section", type=str, default="", help="Optional override: engineering or management")
        parser.add_argument("--featured", action="store_true", help="Mark imported colleges as featured")

    def handle(self, *args, **options):
        path = options["file_path"]
        try:
            records = extract_json_records_from_file(path)
        except Exception as exc:
            raise CommandError(f"Could not read JSON from {path}: {exc}")

        self.stdout.write(f"Loaded {len(records)} records. Importing into VidyaVista...")
        res = import_colleges_clean_records(
            records,
            section_override=options.get("section") or "",
            mark_featured=bool(options.get("featured")),
            batch_size=max(10, int(options.get("batch_size") or 100)),
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Done! total={res['total']}, imported={res['imported']} (created={res['created']}, updated={res['updated']}), skipped={res['skipped']}"
            )
        )
        for err in res.get("errors", []):
            self.stdout.write(self.style.WARNING(f"  WARN: {err}"))
