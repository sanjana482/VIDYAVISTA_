import re

from rest_framework import serializers
from .models import ADMISSION_STATUS, Enquiry, LocationPage, CMSPage, Review, School


def file_or_url(request, file_field, url):
    """Uploaded file ho to uska poora URL, warna link (URL) wali value."""
    if file_field:
        try:
            link = file_field.url
        except ValueError:
            link = ''
        if link:
            return request.build_absolute_uri(link) if request else link
    if url and str(url).startswith('/media/') and request:
        return request.build_absolute_uri(url)
    return url or ''

ADMISSION_LABEL = dict(ADMISSION_STATUS)


def _approved(obj, limit):
    """Approved reviews."""
    rows = getattr(obj, 'approved_reviews', None)
    if rows is None:
        reviews = getattr(obj, '_prefetched_objects_cache', {}).get('review_items')
        if reviews is not None:
            rows = [r for r in reviews if getattr(r, 'is_approved', False)]
        else:
            try:
                rows = list(obj.review_items.filter(is_approved=True).order_by('-created_at')[:limit])
            except Exception:
                rows = []
    return [
        {'name': r.name, 'role': r.role, 'rating': r.rating, 'text': r.text, 'date': r.created_at.date().isoformat()}
        for r in rows[:limit]
    ]


def _admission(obj):
    return {
        'admissionStatus': obj.admission_status,
        'admissionLabel': ADMISSION_LABEL.get(obj.admission_status, 'Admissions Open'),
        'admissionSession': obj.current_admission_session or '',
        'admissionLastDate': obj.admission_last_date.isoformat() if obj.admission_last_date else '',
    }

class SchoolSerializer(serializers.ModelSerializer):
    schoolId = serializers.IntegerField(source='school_id', read_only=True)
    views = serializers.SerializerMethodField()
    real_views = serializers.IntegerField(source="views", read_only=True)
    extra_views = serializers.IntegerField(source="manual_views_boost", read_only=True)

    def get_views(self, obj):
        return int(getattr(obj, "views", 0) or 0) + int(getattr(obj, "manual_views_boost", 0) or 0)

    class Meta:
        model = School
        exclude = ('cover_image',)

    def to_representation(self, obj):
        data = super().to_representation(obj)
        req = self.context.get('request')

        # ---- fee slabs (from FeeComponent rows)
        comps = list(obj.fee_components.all())
        if comps:
            groups = {}
            for c in comps:
                groups.setdefault((c.session, c.class_name or 'All classes'), []).append(
                    {'label': c.name, 'freq': c.frequency, 'amount': c.amount})
            data['feeSlabs'] = [{'session': s, 'cls': cl, 'rows': rows} for (s, cl), rows in groups.items()]

        # ---- cover image & logo: file upload wins, else link
        logo_val = obj.logo_url or ''
        if not logo_val and isinstance(obj.profile, dict):
            logo_val = obj.profile.get('logo_url') or obj.profile.get('logo') or ''
        if not logo_val and hasattr(obj, 'school_accounts'):
            sa_list = list(obj.school_accounts.all())
            sa_with_logo = next((x for x in sa_list if getattr(x, 'logo_file', None)), None)
            if sa_with_logo:
                logo_val = file_or_url(req, sa_with_logo.logo_file, '')
            elif sa_list:
                sa = sa_list[0]
                if isinstance(sa.pending_edit_data, dict):
                    logo_val = sa.pending_edit_data.get('logoUrl') or ''
        if logo_val and str(logo_val).startswith('/media/') and req:
            logo_val = req.build_absolute_uri(logo_val)
        data['logo'] = logo_val
        data['logoUrl'] = logo_val
        data['logo_url'] = logo_val
        data['image'] = file_or_url(req, obj.cover_image, obj.image)

        # ---- highlights / FAQs / gallery: new inline rows win, old JSON is the fallback
        hl = [h.text for h in obj.highlight_items.all()]
        if hl:
            data['highlights'] = hl
        faqs = [{'q': f.question, 'a': f.answer} for f in obj.faq_items.all()]
        if faqs:
            data['faqs'] = faqs
        photos = [file_or_url(req, p.image, p.image_url) for p in obj.photo_items.all()]
        photos = [p for p in photos if p]
        if photos:
            data['gallery'] = photos
            data['photos'] = len(photos)

        # the website shows the first number to call; keep the old "A / B" format it already understands
        data['phone'] = ' / '.join(x for x in (obj.phone, obj.landline) if x)

        # ---- owner
        o = obj.owner
        def _mask_em(em):
            em = (em or '').strip()
            if '@' in em:
                u, d = em.split('@', 1)
                return f'{u[:2]}****@{d}'
            return 'hidden@email.com' if em else ''
        def _mask_ph(ph):
            ph = (ph or '').strip()
            return f'+91 {ph[:2]}XXXXXX{ph[-2:]}' if len(ph) >= 10 else ('+91 XXXXXXXXXX' if ph else '')
        data['owner'] = None if not o else {
            'name': o.name, 'designation': o.designation or 'Verified School Leadership', 'bio': o.bio,
            'email': _mask_em(o.email), 'phone': _mask_ph(o.phone),
            'photo': file_or_url(req, o.photo, o.photo_url),
            'isVerified': True,
        }

        # ---- social links
        social = {
            'youtube': obj.youtube_url, 'facebook': obj.facebook_url, 'instagram': obj.instagram_url,
            'x': obj.x_url, 'linkedin': obj.linkedin_url, 'other': obj.other_url,
        }
        data['social'] = {k: v for k, v in social.items() if v}

        # ---- the website reads these from `profile` (same keys as before)
        prof = dict(obj.profile or {})
        if obj.established: prof['established'] = obj.established
        if obj.students: prof['students'] = obj.students
        if obj.students and obj.teachers: prof['ratio'] = max(1, round(obj.students / obj.teachers))
        elif obj.student_teacher_ratio and re.match(r'\s*\d+', obj.student_teacher_ratio):
            prof['ratio'] = int(re.match(r'\s*(\d+)', obj.student_teacher_ratio).group(1))
        if obj.teachers: prof['teachers'] = obj.teachers
        if obj.campus: prof['campus'] = obj.campus
        if obj.address: prof['address'] = obj.address
        if obj.email: prof['email'] = obj.email
        if obj.website: prof['website'] = obj.website
        prof['admissionStatus'] = ADMISSION_LABEL.get(obj.admission_status, 'Admissions Open')
        data.update(_admission(obj))
        data['profile'] = prof

        # ---- verified badge: Only True if school is claimed by an owner
        data['verified'] = bool(obj.is_claimed)

        # ---- approved parent reviews (latest 10)
        data['reviewList'] = [
            {'name': r.name, 'role': r.role, 'rating': r.rating, 'text': r.text, 'date': r.created_at.date().isoformat()}
            for r in obj.review_items.filter(is_approved=True)[:10]
        ]
        return data


class SchoolListSerializer(serializers.ModelSerializer):
    """Light version for listing pages: no about / FAQs / gallery / fee slabs / owner."""
    schoolId = serializers.IntegerField(source='school_id', read_only=True)
    views = serializers.SerializerMethodField()
    def get_views(self, obj): return (obj.views or 0) + (obj.manual_views_boost or 0)

    class Meta:
        model = School
        fields = ('schoolId', 'slug', 'name', 'area', 'city', 'state', 'board', 'grades', 'type', 'gender',
                  'rating', 'reviews','views', 'fee', 'feeMin', 'feeMax', 'facilities', 'photos',
                  'topRated', 'isFeatured', 'isRecommended', 'phone', 'landline', 'verified')

    def to_representation(self, obj):
        data = super().to_representation(obj)
        req = self.context.get('request')
        data['image'] = file_or_url(req, obj.cover_image, obj.image)
        data['phone'] = ' / '.join(x for x in (obj.phone, obj.landline) if x)
        data.pop('landline', None)
        logo_val = obj.logo_url or ''
        if not logo_val and isinstance(obj.profile, dict):
            logo_val = obj.profile.get('logo_url') or obj.profile.get('logo') or ''
        if logo_val and str(logo_val).startswith('/media/') and req:
            logo_val = req.build_absolute_uri(logo_val)
        data['logo'] = logo_val
        data['logoUrl'] = logo_val
        data['logo_url'] = logo_val
        data['photos'] = getattr(obj, 'photo_count', 0) or obj.photos
        # ---- verified badge: Only True if school is claimed by an owner
        data['verified'] = bool(obj.is_claimed)
        data['reviewList'] = _approved(obj, 3)
        data.update(_admission(obj))
        return data


class ReviewSerializer(serializers.ModelSerializer):
    schoolId = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    schoolSlug = serializers.CharField(write_only=True, required=False, allow_blank=True)
    ratingSports = serializers.IntegerField(source='rating_sports', required=False, min_value=1, max_value=5, default=None, allow_null=True)
    ratingExtracurricular = serializers.IntegerField(source='rating_extracurricular', required=False, min_value=1, max_value=5, default=None, allow_null=True)
    ratingValue = serializers.IntegerField(source='rating_value', required=False, min_value=1, max_value=5, default=None, allow_null=True)
    ratingAcademics = serializers.IntegerField(source='rating_academics', required=False, min_value=1, max_value=5, default=None, allow_null=True)
    ratingInfrastructure = serializers.IntegerField(source='rating_infrastructure', required=False, min_value=1, max_value=5, default=None, allow_null=True)
    ratingSafety = serializers.IntegerField(source='rating_safety', required=False, min_value=1, max_value=5, default=None, allow_null=True)
    photos = serializers.ListField(child=serializers.CharField(), required=False, default=list)

    class Meta:
        model = Review
        fields = (
            'schoolId', 'schoolSlug', 'name', 'role', 'mobile', 'email', 'rating',
            'ratingSports', 'ratingExtracurricular', 'ratingValue',
            'ratingAcademics', 'ratingInfrastructure', 'ratingSafety', 'text', 'photos',
        )

    def validate_mobile(self, v):
        if v and not (len(v) == 10 and v.isdigit() and v[0] in '6789'):
            raise serializers.ValidationError('Enter a valid 10-digit mobile number.')
        return v

    def validate_text(self, v):
        clean = (v or '').strip()
        if len(clean) < 20:
            raise serializers.ValidationError('Please write at least 20 characters in your review.')
        return clean

    def validate_photos(self, v):
        if len(v) > 5:
            return v[:5]
        return v

    def create(self, validated):
        sid = validated.pop('schoolId', None)
        sslug = validated.pop('schoolSlug', None)

        school = None
        if sslug:
            school = School.objects.filter(slug=sslug, isActive=True).first()
        if not school and sid:
            school = School.objects.filter(school_id=sid, isActive=True).first()
        if not school and sid:
            school = School.objects.filter(pk=sid, isActive=True).first()
        if not school:
            raise serializers.ValidationError({'schoolId': 'School not found.'})

        request = self.context.get('request')
        user = getattr(request, 'user', None) if request and request.user.is_authenticated else None
        extra = {}
        if user:
            extra['parent_user'] = user

        # Submitted reviews must be approved by the admin before appearing publicly
        return Review.objects.create(school=school, is_approved=False, **extra, **validated)


class EnquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = Enquiry
        fields = '__all__'
        read_only_fields = ('status', 'adminNote', 'created_at', 'updated_at')

    def validate_mobile(self, value):
        if not (len(value) == 10 and value.isdigit() and value[0] in '6789'):
            raise serializers.ValidationError('Enter a valid 10-digit Indian mobile number.')
        return value


class LocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = LocationPage
        exclude = ('image',)

    def to_representation(self, obj):
        data = super().to_representation(obj)
        data['cover'] = file_or_url(self.context.get('request'), obj.image, obj.image_url)
        data['highlights'] = [h.text for h in obj.highlight_items.all()]
        rows = [{'q': f.question, 'a': f.answer} for f in obj.faq_items.all()]
        if rows:
            data['faqs'] = rows
        return data


class CMSPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CMSPage
        fields = [
            'id', 'slug', 'title', 'category', 'subtitle',
            'meta_title', 'meta_description', 'canonical_url',
            'content_html', 'sections', 'faqs', 'is_published',
            'created_at', 'updated_at'
        ]


# --- Curated SEO Ranking Serializers ---
from .models import CuratedRankingPage, CuratedRankingItem, CuratedRankingFAQ, CuratedRankingHighlight

class CuratedRankingItemSerializer(serializers.ModelSerializer):
    school = SchoolListSerializer(read_only=True)
    school_id = serializers.PrimaryKeyRelatedField(
        queryset=School.objects.all(), source='school', write_only=True
    )

    class Meta:
        model = CuratedRankingItem
        fields = (
            'id', 'rank', 'custom_badge', 'editorial_review',
            'custom_fee_info', 'order', 'school', 'school_id'
        )


class CuratedRankingFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = CuratedRankingFAQ
        fields = ('id', 'question', 'answer', 'order')


class CuratedRankingHighlightSerializer(serializers.ModelSerializer):
    class Meta:
        model = CuratedRankingHighlight
        fields = ('id', 'text', 'order')


class CuratedRankingListSerializer(serializers.ModelSerializer):
    schools_count = serializers.IntegerField(source='items.count', read_only=True)
    hero_image = serializers.SerializerMethodField()

    class Meta:
        model = CuratedRankingPage
        fields = (
            'id', 'title', 'slug', 'category', 'badge',
            'meta_title', 'meta_description', 'keywords',
            'intro_summary', 'hero_image', 'hero_image_url',
            'schools_count', 'show_on_homepage', 'order',
            'created_at', 'updated_at'
        )

    def get_hero_image(self, obj):
        req = self.context.get('request')
        return file_or_url(req, obj.hero_image, obj.hero_image_url)


class CuratedRankingDetailSerializer(serializers.ModelSerializer):
    items = CuratedRankingItemSerializer(many=True, read_only=True)
    faqs = CuratedRankingFAQSerializer(many=True, read_only=True)
    highlights = CuratedRankingHighlightSerializer(many=True, read_only=True)
    hero_image = serializers.SerializerMethodField()

    class Meta:
        model = CuratedRankingPage
        fields = (
            'id', 'title', 'slug', 'category', 'badge',
            'meta_title', 'meta_description', 'keywords', 'canonical_url',
            'intro_summary', 'detailed_description', 'conclusion_text',
            'hero_image', 'hero_image_url', 'is_published', 'show_on_homepage',
            'views_count', 'created_at', 'updated_at',
            'items', 'faqs', 'highlights'
        )

    def get_hero_image(self, obj):
        req = self.context.get('request')
        return file_or_url(req, obj.hero_image, obj.hero_image_url)
