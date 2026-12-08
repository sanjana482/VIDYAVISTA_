(function($) {
    'use strict';
    $(document).ready(function() {
        var submitTimer = null;
        // Auto-submit horizontal filter dropdowns as soon as user changes selection
        $(document).on('change select2:select select2:clear', '.search-filter', function() {
            var $field = $(this);
            var $form = $field.closest('form');
            if ($form.length) {
                clearTimeout(submitTimer);
                submitTimer = setTimeout(function() {
                    $form.submit();
                }, 100);
            }
        });
    });
})(jQuery);
