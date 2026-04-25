(function( $ ) {
    'use strict';

    $(function () {

        let $form = $('.magazin__form form input');
        if($form.length > 0) {
            $form.autocomplete({
                source: function(request, response){
                    $.ajax({
                        url: '/wp-content/plugins/woocommerce-magazine/app/Short.php',
                        dataType: 'json',
                        data: {
                            maxRows: 12,
                            nameStartsWith: request.term
                        },
                        success: function(data) {
                            response($.map(data.data, function(item) {
                                return {
                                    link: item.link,
                                    label: item.title,
                                    image: item.image,
                                    excerpt: item.excerpt,
                                }
                            }))
                        }
                    })
                },
                select: function( event, ui ) {
                    location.href = ui.item.link;
                    return false;
                },
                minLength: 2
            }).data("ui-autocomplete")._renderItem = function (ul, item) {
                    var inner_html =
                        '<a href="' + item.link + '">' +
                            '<div class="list_item_container">' +
                                (item.image ? '<div class="image"><img src="' + item.image + '"/></div>' : '') +
                                '<div class="description">' + item.label + '</div>' +
                            '</div>' +
                        '</a>';
                    return $("<li></li>")
                        .data("ui-autocomplete-item", item)
                        .append(inner_html)
                        .appendTo(ul);
            };
        }
    });

})( jQuery );