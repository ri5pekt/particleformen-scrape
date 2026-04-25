jQuery(document).ready(function($) {
    let cur_offer_num = 0;
    const max_offers = $(".all-upsells .box-upsell").length;
  
    $(document).on('click', '.add-product-ajax', function(e) {
        e.preventDefault();  // Prevent the click from going to the link
        let button = $(this); 

        if ($(button).hasClass('loading')) {
            // Button is already being processed, ignore the click
            return;
        }
        $(button).addClass('loading');

        let product_id = $(button).data('product-id');
        let variation_id = $(button).data('variation-id') || '';
        let discounted_price = $(button).data('discounted-price');
        let add_or_upgrade = $(button).data('action');
        let triggered_product = $(button).data('triggered-product');
        let sub_period = $(button).data('sub-period') || '';
        let sub_frequency = $(button).data('sub-frequency') || '';
        let units = $(button).data('sub-units') || '';
        let sku = $(button).data('sku') || '';
        let productName = $(button).data('product-name') || '';

        let data = {
            'action': 'uo_add_to_cart',
            'product_id': product_id,
            'sku': sku,
            'product_name': productName, 
            'variation_id': variation_id,
            'discounted_price': discounted_price,
            'add_or_upgrade': add_or_upgrade,
            'triggered_product': triggered_product,
            'sub_period': sub_period,
            'sub_frequency': sub_frequency,
            'units': units,
        };

        console.log(data);

        pushUpsellToDataLayer(data);

        $.ajax({
            url: wc_cart_params.ajax_url,
            method: 'post',
            data: data 
        }).done(function(response) {
            console.log('response: ')
            console.log(response)
            if (response.error != 'undefined' && response.error) {
                return true;
            } else {
                $(button).removeClass('loading');
                let $update = $('[name="update_cart"]');
                if ($update.length > 0) {
                    $update.removeAttr('disabled');
                    $update.trigger("click");
                }

                showNextOffer();
            }
        });
    });

    function showNextOffer() {
        $("main > .green-block").remove();
        let cur_offer_el = $(".all-upsells .box-upsell").eq(cur_offer_num);
        cur_offer_el.fadeOut(function(){
            cur_offer_num += 1;
            if(cur_offer_num < max_offers) {
                cur_offer_el = $(".all-upsells .box-upsell").eq(cur_offer_num);
                cur_offer_el.fadeIn();
            }
        });
    }
});

function pushUpsellToDataLayer(data) {
    if (window.dataLayer) {
        var item_purchase_type = "one time";
        var quantity = 1;
        var item_variant = 1;
        if(data.sub_frequency) {
            item_purchase_type = "subscription";
            quantity = data.units || 1;
            item_variant = data.sub_frequency;
        }
        dataLayer.push({ ecommerce: null }); 

        var dataLayerObject = {
            event: 'pfm_add_to_cart',
            event_location: 'Order Upgrade Box',
            ecommerce: {
                items: [{
                    item_name: data.product_name || 'Unknown Product', // Product name
                    item_id: (data.product_id || '').toString(),
                    item_sku: (data.sku || '').toString(),
                    item_stock_level: 'in stock',
                    item_location: 'Order Upgrade Box',
                    item_variant: (item_variant || '').toString(),
                    price: data.discounted_price || 0,
                    quantity: quantity,
                    item_purchase_type: item_purchase_type,
                    currency: jQuery("body").data("currency") || 'USD'
                }]
            }
        }
        window.dataLayer.push(dataLayerObject);
    }
}