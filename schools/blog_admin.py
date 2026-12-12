"""Django admin for blog posts. Imported from admin.py (one line)."""
from django import forms
from django.contrib import admin, messages
from django.utils import timezone
from django.utils.html import format_html

from .models import BlogPost


class BlogPostForm(forms.ModelForm):
    class Meta:
        model = BlogPost
        fields = '__all__'
        labels = {
            'views': 'Real Views (Auto-counted)',
            'manual_views_boost': 'Extra Views (Manual Boost)',
        }
        widgets = {
            'excerpt': forms.Textarea(attrs={'rows': 3, 'placeholder': 'Short hero description / summary shown below the title and on blog cards...'}),
            'body': forms.Textarea(attrs={'rows': 24, 'class': 'vv-blog-editor'}),
            'published_at': forms.DateInput(attrs={'type': 'date'}, format='%Y-%m-%d'),
            'meta_title': forms.TextInput(attrs={'placeholder': 'SEO Title for Google Search (50-65 chars)'}),
            'meta_description': forms.Textarea(attrs={'rows': 2, 'placeholder': 'SEO Meta Description for Google Search (120-160 chars)'}),
        }


@admin.register(BlogPost)
class BlogPostAdmin(admin.ModelAdmin):
    form = BlogPostForm
    list_display = ('thumb', 'title', 'category', 'published_at', 'real_views_col', 'manual_views_boost', 'total_views_col', 'status', 'is_published')
    list_display_links = ('thumb', 'title')
    list_editable = ('published_at', 'manual_views_boost', 'is_published')
    readonly_fields = ('real_views_col', 'total_views_col')
    list_filter = ('is_published', 'category', 'published_at')
    search_fields = ('title', 'excerpt', 'body', 'category', 'meta_title', 'meta_description')
    date_hierarchy = 'published_at'
    prepopulated_fields = {'slug': ('title',)}
    save_on_top = True
    actions = ('publish_keep_dates', 'publish_today', 'move_to_draft')

    fieldsets = (
        ('1. Hero Title, URL & Hero Description', {
            'fields': ('title', 'slug', 'category', 'excerpt'),
            'description': 'Title appears as the Hero H1 and Excerpt appears as the Hero subtitle/description.'
        }),
        ('2. Article Content (Visual Editor + HTML + Photos + Tables + Colors)', {
            'fields': ('body',),
            'description': 'Use headings (H1-H4), colors, tables, photos, or click </> Source to paste/edit raw HTML.'
        }),
        ('3. Cover Photo', {'fields': ('cover_image', 'cover_alt')}),
        ('4. Draft / Publish Status & Custom Date', {
            'fields': ('is_published', 'published_at', 'author', ('real_views_col', 'manual_views_boost', 'total_views_col')),
            'description': 'Untick Published to save as Draft. Set any past, present, or future Publish Date.'
        }),
        ('5. SEO Meta Title & Meta Description', {
            'fields': ('meta_title', 'meta_description'),
            'description': 'Custom Google Search Title & Description for this blog post.'
        }),
        ('6. Button at the end (optional)', {'fields': ('cta_label', 'cta_url'), 'classes': ('collapse',)}),
    )

    class Media:
        css = {
            'all': ('https://cdnjs.cloudflare.com/ajax/libs/jodit/3.24.9/jodit.min.css',)
        }
        js = ('https://cdnjs.cloudflare.com/ajax/libs/jodit/3.24.9/jodit.min.js', 'schools/blog_editor.js')

    @admin.action(description='Publish selected posts (keep their custom dates)')
    def publish_keep_dates(self, request, queryset):
        n = queryset.update(is_published=True)
        messages.success(request, f'{n} blog post(s) published with their selected dates.')

    @admin.action(description="Publish selected posts with Today's date")
    def publish_today(self, request, queryset):
        n = queryset.update(is_published=True, published_at=timezone.localdate())
        messages.success(request, f'{n} blog post(s) published with today\'s date.')

    @admin.action(description='Move selected posts to Draft (unpublish)')
    def move_to_draft(self, request, queryset):
        n = queryset.update(is_published=False)
        messages.success(request, f'{n} blog post(s) moved to Draft.')

    @admin.display(description='Real Views', ordering='views')
    def real_views_col(self, obj):
        return int(obj.views or 0)

    @admin.display(description='Total Views (Real + Extra)')
    def total_views_col(self, obj):
        return int(obj.views or 0) + int(obj.manual_views_boost or 0)

    @admin.display(description='Photo')
    def thumb(self, obj):
        if not obj.cover_image:
            return '-'
        try:
            return format_html('<img src="{}" style="height:44px;width:70px;object-fit:cover;border-radius:6px">', obj.cover_image.url)
        except ValueError:
            return '-'

    @admin.display(description='Status')
    def status(self, obj):
        if not obj.is_published:
            return format_html('<span style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700;">Draft</span>')
        if obj.is_live:
            return format_html('<span style="background:#dcfce7;color:#166534;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700;">Live</span>')
        return format_html('<span style="background:#e0f2fe;color:#075985;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700;">Scheduled</span>')
