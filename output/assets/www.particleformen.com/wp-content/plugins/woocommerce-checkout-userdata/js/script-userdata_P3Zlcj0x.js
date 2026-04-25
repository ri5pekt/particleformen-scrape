const removeTags = (str) => {
    if ((str===null) || (str===''))
        return false;
    else
        str = str.toString();

    return str.replace( /(<([^>]+)>)/ig, '');
}

const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
}

window.addEventListener('load', () => {
    const cookieFlag = getCookie('billing_flag_phone');
    const flag = document.querySelector('.iti__selected-flag .iti__flag');
    if (flag) {
        flag.classList.add(cookieFlag);
    }
});

window.addEventListener('beforeunload', () => {
    const fields = [
        'billing_email',
        'billing_first_name',
        'billing_last_name',
        'billing_address_1',
        'billing_address_2',
        'billing_country',
        'billing_state',
        'billing_postcode',
        'billing_city',
        'billing_phone',
        'shipping_first_name',
        'shipping_last_name',
        'shipping_address_1',
        'shipping_address_2',
        'shipping_country',
        'shipping_state',
        'shipping_postcode',
        'shipping_city',
    ];

    fields.forEach(field => {
        if (document.querySelector(`#${field}`) && document.querySelector(`#${field}`).value) {
            document.cookie = field + '=' + encodeURIComponent(removeTags(document.querySelector(`#${field}`).value)) + '; max-age=18000; secure; samesite=lax';
        }
    });

    document.cookie = 'billing_flag_phone=' + encodeURIComponent(removeTags(document.querySelector('.iti__selected-flag .iti__flag').classList[1])) + '; max-age=18000; secure; samesite=lax';

});