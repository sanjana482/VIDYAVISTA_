from django.db import models
from django.utils.text import slugify


class CollegeCategorySettings(models.Model):
    """Singleton settings controlling category availability & Higher-Ed homepage/listing copy."""

    play_school_enabled = models.BooleanField(default=False)
    boarding_enabled = models.BooleanField(default=True)
    day_enabled = models.BooleanField(default=True)
    engineering_enabled = models.BooleanField(default=True)
    management_enabled = models.BooleanField(default=True)

    engineering_title = models.CharField(max_length=160, default="Engineering Colleges")
    engineering_badge = models.CharField(max_length=80, default="B.Tech / M.Tech")
    engineering_subtitle = models.TextField(
        default="Compare top IITs, NITs, IIITs & private engineering campuses by JEE/State CET cutoffs, fees, and placement packages."
    )

    management_title = models.CharField(max_length=160, default="Management Colleges")
    management_badge = models.CharField(max_length=80, default="MBA / PGDM")
    management_subtitle = models.TextField(
        default="Explore premier B-Schools across India by CAT/MAT/XAT cutoffs, ROI, median CTC, and corporate recruiters."
    )

    updated_by = models.CharField(max_length=120, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "college_category_settings"
        verbose_name = "Category & Higher-Ed Settings"
        verbose_name_plural = "Category & Higher-Ed Settings"

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return "VidyaVista Category & Higher-Ed Settings"


class College(models.Model):
    canonical_key = models.CharField(max_length=500, unique=True)
    name = models.TextField(db_index=True)
    popular_name = models.TextField(blank=True, null=True)
    slug = models.SlugField(max_length=500, unique=True, blank=True, null=True, db_index=True)
    country = models.CharField(max_length=64, default="India", blank=True)
    state = models.CharField(max_length=100, db_index=True)
    city = models.CharField(max_length=100, db_index=True)
    locality = models.TextField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    pincode = models.CharField(max_length=24, blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    website = models.TextField(blank=True, null=True)
    phone = models.TextField(blank=True, null=True)
    email = models.TextField(blank=True, null=True)

    # Stored as JSON lists so both PostgreSQL and SQLite work seamlessly
    sections = models.JSONField(default=list, blank=True)
    streams = models.JSONField(default=list, blank=True, null=True)
    specialties = models.JSONField(default=list, blank=True)
    institution_type = models.CharField(max_length=120, blank=True, null=True)
    ownership = models.CharField(max_length=80, blank=True, null=True)
    established_year = models.IntegerField(blank=True, null=True)
    affiliation = models.TextField(blank=True, null=True)
    accreditation = models.JSONField(default=list, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    campus_description = models.TextField(blank=True, null=True)

    logo = models.ImageField(upload_to="college_logos/", blank=True, null=True)
    logo_url = models.TextField(blank=True, null=True)
    cover_image = models.ImageField(upload_to="college_covers/", blank=True, null=True)
    cover_image_url = models.TextField(blank=True, null=True)

    highest_package_lpa = models.DecimalField(max_digits=7, decimal_places=2, blank=True, null=True)
    average_package_lpa = models.DecimalField(max_digits=7, decimal_places=2, blank=True, null=True)
    median_package_lpa = models.DecimalField(max_digits=7, decimal_places=2, blank=True, null=True)
    placement_percent = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    data_warnings = models.JSONField(default=list, blank=True, null=True)
    scraped_at = models.DateTimeField(blank=True, null=True)

    # Operational / visibility fields
    rating = models.FloatField(default=4.4)
    manual_rating = models.FloatField(blank=True, null=True)
    extra_reviews = models.PositiveIntegerField(default=0)
    view_count = models.PositiveIntegerField(default=0)
    extra_views = models.PositiveIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False)
    is_recommended = models.BooleanField(default=False)
    top_rated = models.BooleanField(default=False)
    status = models.CharField(max_length=32, default="published", db_index=True)

    # SEO fields
    seo_title = models.TextField(blank=True, null=True)
    seo_description = models.TextField(blank=True, null=True)
    focus_keyword = models.TextField(blank=True, null=True)
    canonical_url = models.TextField(blank=True, null=True)
    meta_robots = models.CharField(max_length=64, default="index, follow", blank=True)
    image_alt_text = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "colleges"
        ordering = ["name"]
        indexes = [
            models.Index(fields=["name"], name="colleges_name_idx"),
            models.Index(fields=["city"], name="colleges_city_idx"),
            models.Index(fields=["state"], name="colleges_state_idx"),
            models.Index(fields=["slug"], name="colleges_slug_idx"),
        ]

    @property
    def effective_rating(self):
        return float(self.manual_rating) if self.manual_rating is not None else float(self.rating or 4.4)

    @property
    def effective_views(self):
        return int(self.view_count or 0) + int(self.extra_views or 0)

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)[:460] or "college"
            slug_candidate = base
            idx = 1
            while College.objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
                slug_candidate = f"{base}-{idx}"
                idx += 1
            self.slug = slug_candidate
        if not self.canonical_key:
            self.canonical_key = slugify(f"{self.name}-{self.city}-{self.state}")[:480] or self.slug
        super().save(*args, **kwargs)

    def __str__(self):
        secs = ", ".join(self.sections or [])
        return f"{self.name} ({secs})" if secs else self.name


class CollegeSource(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="sources")
    source_name = models.CharField(max_length=64, default="collegedekho.com")
    source_url = models.TextField()

    class Meta:
        db_table = "college_sources"


class CollegeCourse(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="courses")
    degree = models.TextField()
    specialization = models.TextField(default="", blank=True)
    display_name = models.TextField(blank=True, null=True)
    level = models.CharField(max_length=128, blank=True, null=True)
    stream = models.CharField(max_length=128, blank=True, null=True)
    duration = models.CharField(max_length=128, blank=True, null=True)
    seats = models.IntegerField(blank=True, null=True)
    eligibility = models.TextField(blank=True, null=True)
    exams_accepted = models.JSONField(default=list, blank=True, null=True)
    fee_min_inr = models.IntegerField(blank=True, null=True)
    fee_max_inr = models.IntegerField(blank=True, null=True)
    fee_period = models.CharField(max_length=64, blank=True, null=True)
    fee_raw_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "college_courses"


class CourseFee(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="fees")
    fee_type = models.CharField(max_length=64, default="tuition")
    label = models.TextField()
    category = models.CharField(max_length=255, default="All", blank=True)
    period = models.CharField(max_length=64, default="", blank=True)
    duration_years = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True)
    amount_min_inr = models.IntegerField(blank=True, null=True)
    amount_max_inr = models.IntegerField(blank=True, null=True)
    annual_fee_min_inr = models.IntegerField(blank=True, null=True)
    annual_fee_max_inr = models.IntegerField(blank=True, null=True)
    total_fee_min_inr = models.IntegerField(blank=True, null=True)
    total_fee_max_inr = models.IntegerField(blank=True, null=True)
    raw_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "course_fees"


class CollegePlacement(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="placements")
    year = models.CharField(max_length=32, default="", blank=True)
    course = models.CharField(max_length=120, default="Overall", blank=True)
    highest_package_lpa = models.DecimalField(max_digits=7, decimal_places=2, blank=True, null=True)
    average_package_lpa = models.DecimalField(max_digits=7, decimal_places=2, blank=True, null=True)
    median_package_lpa = models.DecimalField(max_digits=7, decimal_places=2, blank=True, null=True)
    placement_percent = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    students_placed = models.IntegerField(blank=True, null=True)
    recruiters_count = models.IntegerField(blank=True, null=True)

    class Meta:
        db_table = "college_placements"


class CollegeRecruiter(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="recruiters")
    company_name = models.TextField()

    class Meta:
        db_table = "college_recruiters"


class CollegeCutoff(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="cutoffs")
    exam = models.CharField(max_length=255)
    year = models.IntegerField(blank=True, null=True)
    round = models.CharField(max_length=255, default="", blank=True)
    course = models.TextField()
    quota = models.CharField(max_length=128, default="", blank=True)
    category = models.CharField(max_length=255, default="General", blank=True)
    gender = models.CharField(max_length=128, default="Gender-Neutral", blank=True)
    opening_rank = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    closing_rank = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    metric_type = models.CharField(max_length=64, default="rank", blank=True)
    metric_label = models.TextField(blank=True, null=True)
    source_table = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "college_cutoffs"


class CollegeRanking(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="rankings")
    agency = models.CharField(max_length=120)
    year = models.IntegerField(blank=True, null=True)
    category = models.CharField(max_length=120, default="", blank=True)
    rank = models.IntegerField()

    class Meta:
        db_table = "college_rankings"


class CollegeScholarship(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="scholarships")
    name = models.TextField()
    amount_raw = models.TextField(blank=True, null=True)
    eligibility = models.TextField(blank=True, null=True)
    details = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "college_scholarships"


class CollegeFacility(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="facilities")
    facility = models.TextField()
    description = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "college_facilities"


class CollegeHighlight(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="highlights")
    label = models.TextField()
    value = models.TextField()

    class Meta:
        db_table = "college_highlights"


class CollegeContact(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="contacts")
    type = models.CharField(max_length=32)
    value = models.TextField()
    role = models.CharField(max_length=64, default="general", blank=True, null=True)
    source = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "college_contacts"


class CollegeImportantDate(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="important_dates")
    date_type = models.CharField(max_length=64, blank=True, null=True)
    event = models.TextField()
    date_text = models.TextField()
    year = models.IntegerField(blank=True, null=True)
    course = models.TextField(blank=True, null=True)
    exam = models.CharField(max_length=120, blank=True, null=True)
    status = models.CharField(max_length=64, blank=True, null=True)
    heading = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "college_important_dates"


class CollegeEntranceExam(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="entrance_exams")
    exam = models.CharField(max_length=120)
    event = models.TextField(blank=True, null=True)
    date_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "college_entrance_exams"


class CollegeFAQ(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="faqs")
    question = models.TextField()
    answer = models.TextField()

    class Meta:
        db_table = "college_faqs"


class CollegeSocialLink(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="social_links")
    platform = models.CharField(max_length=64)
    url = models.TextField()

    class Meta:
        db_table = "college_social_links"


class CollegeDocument(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="documents")
    title = models.TextField(blank=True, null=True)
    doc_type = models.CharField(max_length=64, blank=True, null=True)
    url = models.TextField()

    class Meta:
        db_table = "college_documents"


class CollegeImage(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="images")
    kind = models.CharField(max_length=64, blank=True, null=True)
    caption = models.TextField(blank=True, null=True)
    url = models.TextField()

    class Meta:
        db_table = "college_images"
