
jQuery(document).ready(function ($) {
    // Listen for change event on the checkbox
    $('#package-protection-toggle').on('change', function () {
        // Check if the checkbox is checked
        let isChecked = $(this).prop('checked');

        // Get the product ID and protected price from data attributes
        let productId = $(this).data('product-ids'); // Replace with the actual product ID
        let protectedPrice = parseFloat($(this).data('product-protected-price')); // Replace with the actual protected price

        // Calculate the total price based on checkbox state
        let totalPrice = isChecked ? protectedPrice : 0;

        // Use AJAX to add or remove the product from the cart with the calculated price
        $.ajax({
            type: 'POST',
            url: wc_cart_fragments_params.ajax_url,
            data: {
                action: 'add_custom_fee_to_cart',
                package_protection_off: isChecked ? 0 : 1,
            },
            success: function (response) {
                if (response) {
                    console.log("Protection off? " + response)
                    jQuery(document.body).trigger("update_checkout");
                    let $update = $('[name="update_cart"]');
                    if ($update.length > 0) {
                        $update.removeAttr('disabled');
                        $update.trigger("click");
                    }
                }
            }
        });
    });
});