jQuery(document).ready(function ($) {
    let isSubmitting = false;
    const submissionTimeout = 5000

    $('#submit-ticket-form').on('submit', function (e) {

        if (!this.checkValidity()) {
            return; // Let the browser handle validation
        }

        e.preventDefault(); // Prevent the default form submission

        if (isSubmitting) {
            alert('Please wait a moment before submitting again.');
            return;
        }

        isSubmitting = true;

        const $submitButton = $(this).find('button[type="submit"]');
        $submitButton.addClass('loading').text('Submitting...'); // Add loading class and update button text

        const formData = {
            action: 'submit_ticket',
            full_name: $('#full_name').val(),
            email: $('#email').val(),
            order_number: $('#order_number').val(),
            message: $('#message').val(),
            subject: $('#subject').val(),
            email_list: $('#email_list').val(),
        };

        $.ajax({
            url: wc_cart_fragments_params.ajax_url,
            type: 'POST',
            data: formData,
            success: function (response) {
                $submitButton.removeClass('loading').text('SEND'); // Reset button state
                if (response.success) {
                    $('.form-container form').fadeOut(function () {
                        $('<div class="success-message">Thank you! Your ticket has been submitted successfully. Our support team will contact you soon.</div>')
                            .hide()
                            .appendTo('.form-container')
                            .fadeIn();
                    });
                } else {
                    alert('An error occurred: ' + response.data);
                }


                window.dataLayer = window.dataLayer || [];
                window.dataLayer.push({
                    event: "email_opt_in",
                    form_id: 'Ticket Submit',
                    form_name: 'Ticket Submit',
                    email: formData.email,
                });
            },
            error: function () {
                $submitButton.removeClass('loading').text('SEND'); // Reset button state
                alert('Failed to submit the ticket. Please try again.');
            },
            complete: function () {
                setTimeout(() => {
                    isSubmitting = false;
                }, submissionTimeout);
            },
        });
    });
});