(function( $ ) {
    'use strict';

    $(function () {
        $(document.body).on('click','.wfob-add-to-cart', function () {
            let $this = $(this);

            let $block = $this.closest('body').block({
                message: null,
                overlayCSS: {
                    background: '#fff',
                    opacity: 0.6
                }
            });

            $.ajax({
                type : "POST",
                url: woocommerce_params.ajax_url,
                data: {
                    action : $this.data('action'),
                    type : 'post',
                    product_key : $this.data('product_key'),
                    wfob_id : $this.data('wfob_id'),
                    cart_key : $this.data('cart_key'),
                    qty : $this.data('qty'),
                    bump_page: 'cart'
                },
                complete : function() {
                    $block.unblock();
                    $( 'html, body' ).animate( {
                        scrollTop: 0
                    }, 0 );
                    window.location.reload();
                    // window.location.href = window.location.origin + window.location.pathname + '#top-cart-form';
                },
                error: function(errorThrown) {
                    $block.unblock();
                    console.log(errorThrown);
                }
            });


            return false;
        })
    });

})( jQuery );