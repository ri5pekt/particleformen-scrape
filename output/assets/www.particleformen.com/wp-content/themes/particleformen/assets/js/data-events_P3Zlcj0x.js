jQuery(document).ready(function ($) {
   
    window.dataLayer = window.dataLayer || [];
    window.addEventListener("klaviyoForms", function (e) {
        if (e.detail.type == "submit") {
            dataLayer.push({
                event: "email_opt_in",
                form_id: e.detail.formId,
                form_name: e.detail.metaData.$source,
                email: e.detail.metaData.$email,
            });
        }
    });


    $('.describe .submit').on('click', function(event) {
        var $form = $(this).closest('form'); 
        var email = $form.find('input[name="email"]').val().trim();
        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (emailRegex.test(email)) {
            window.dataLayer.push({
                event: "email_opt_in",
                form_id: 'newsletter',
                form_name: 'newsletter',
                email: email
            });
        }
    });
});
