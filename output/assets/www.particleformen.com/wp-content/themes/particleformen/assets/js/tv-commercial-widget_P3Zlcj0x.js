jQuery(function($){
    let shown = false;
    function showWidget(){
        $('.commercial-widget').css({
            transition: 'transform .5s ease, opacity .5s ease',
            transform: 'translateX(0)',
            opacity: '1'
        });
    }
    $(window).on('scroll', function(){
        if (shown) return;
        let pct = $(window).scrollTop() / ($(document).height() - $(window).height()) * 100;
        if (pct >= 9) { shown = true; showWidget(); }
    });
    $(document).on('click', '.commercial-widget .close, .commercial-widget .play', function(){
        $('.commercial-widget').css({ transform:'translateX(-50px)', opacity:0 });
        setTimeout(() => $('.commercial-widget').remove(), 500);
    });
});