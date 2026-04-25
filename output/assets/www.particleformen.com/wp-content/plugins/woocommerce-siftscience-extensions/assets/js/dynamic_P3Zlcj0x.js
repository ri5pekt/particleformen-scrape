(function( $ ) {
    'use strict';

    let $need_check = false;

    function setFb() {
        let $array = {
            content_ids: [],
            content_type: 'product',
            value: 0,
            currency: 'USD'
        };

        function checkBillingForm() {
            let $elements = $('.validate-required, .validate-state, .validate-postcode'),
                $boolean = true;

            if($elements.length > 0) {
                $elements.each(function () {
                    let $this = $(this),
                        $div = $this.closest('.shipping_address'),
                        $need = true;

                    if($div.length > 0) {
                        if(!$('#ship-to-different-address-checkbox').prop('checked')) {
                            $need = false;
                        }
                    }

                    if($boolean && $need) {
                        if($this.hasClass('woocommerce-invalid')) {
                            $boolean = false;
                            this.scrollIntoView({block: "center", inline: "center"});
                        } else {
                            $this.find('input, select').each(function () {
                                let $el_this = $(this);
                                if(!$el_this.val()) {
                                    if($need_check) {
                                        $el_this.closest('p').addClass('woocommerce-invalid');
                                    }
                                    $boolean = false;
                                    this.scrollIntoView({block: "center", inline: "center"});
                                } else {
                                    $el_this.closest('p').removeClass('woocommerce-invalid');
                                }
                            })
                        }
                    }
                });
            }

            return $boolean;
        }

        $(document.body).on('click','#place_order', function ( e ) {
            let $boolean = checkBillingForm();

            if(!$boolean) {
                e.stopImmediatePropagation();
                return false;
            }
        })

        function checkInput( $_this, $boolean ) {
            let $p = $_this.closest('p');
                $array = ['billing_first_name', 'billing_last_name', 'shipping_first_name', 'shipping_last_name'];
            if($array.includes($_this.attr('name'))) {
                if(!/[\p{Alpha}]/gu.test($_this.val())) {
                    if($boolean && $need_check) {
                        $p.removeClass('woocommerce-good').addClass('woocommerce-invalid')
                    }
                } else {
                    $p.removeClass('woocommerce-invalid').addClass('woocommerce-good')
                }
            } else if($_this.attr('name') == 'billing_email') {
                if(!/^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/.test($_this.val())) {
                    if($boolean && $need_check) {
                        $p.removeClass('woocommerce-good').addClass('woocommerce-invalid')
                    }
                } else {
                    $p.removeClass('woocommerce-invalid').addClass('woocommerce-good')
                }
            } else {
                if(!$_this.val()) {
                    if($boolean && $need_check) {
                        $p.removeClass('woocommerce-good').addClass('woocommerce-invalid')
                    }
                } else {
                    $p.removeClass('woocommerce-invalid').addClass('woocommerce-good')
                }
            }
        }

        function need_check_form() {
            $('input').each(function () {
                let $this = $(this);

                if($this.attr('type') !== 'checkbox') {
                    $this.on('keyup change', function () {
                        let $_this = $(this);
                        $need_check = true;
                        checkInput( $_this, true )
                    })

                    checkInput( $this, false )
                }
            });

            $('select').each(function () {
                let $this = $(this);
                $this.on('change', function () {
                    let $_this = $(this);
                    $need_check = true;
                    checkSelect($_this, true)
                })

                checkSelect($this, false)
            });
        }

        $(document.body).on('need_check_form', function () {
            need_check_form()
        })

        setTimeout(function () {
            need_check_form()
        }, 50)

        function checkSelect($_this, boolean) {
            let $p = $_this.closest('p');

            if($_this.val()) {
                $p.removeClass('woocommerce-invalid').addClass('woocommerce-good')
            } else {
                if(boolean  && $need_check) {
                    $p.removeClass('woocommerce-good').addClass('woocommerce-invalid')
                }
            }
        }

        function checkPaymentMethod( $method ) {
            let $this = $( '.custom_payment_review'),
                $array = ['braintree_cc', 'braintree_paypal'],
                $check = checkBillingForm();
            if($array.includes($method)) {
                if(!$check) {
                    $this.addClass('active')
                } else {
                    $this.removeClass('active')
                }
            } else {
                $this.removeClass('active')
            }
        }

        $( document.body ).on( 'updated_checkout', function (data) {
            let $payment_method =  $('input[name=payment_method]');
            checkPaymentMethod( $payment_method.val() )
        } )

        $(document.body).on('change', 'input[name=payment_method]', function () {
            let $this = $(this),
                $braintree_cc = $('.wc_payment_method.payment_method_braintree_cc .woocommerce-error');

            checkPaymentMethod( $this.val() )

            if($braintree_cc.length > 0) {
                $braintree_cc.remove()
            }
        })

        $( document.body ).on( 'click', '.custom_payment_review', function () {
            $need_check = true;
            checkBillingForm()
        })

        $( document.body ).on( 'country_to_state_changed', function (country, $wrapper ) {
            $('#billing_state, #shipping_state').each(function () {
                let $this = $(this);
                $this.on('change', function () {
                    let $_this = $(this);
                    checkSelect($_this, true)
                })

                checkSelect($this, false)
            });
        } )

    }

})( jQuery );