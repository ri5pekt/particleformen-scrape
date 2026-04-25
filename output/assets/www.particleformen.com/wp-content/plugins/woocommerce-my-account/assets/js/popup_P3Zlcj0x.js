window.addEventListener("load", () => {

const popups = [
    {
        "popup": document.querySelector(".my-account-popup"),
        "button": document.querySelector(".show-popup")
    },
    {
        "popup": document.querySelector(".my-account-popup.billing"),
        "button": document.querySelector(".woocommerce-Addresses .u-column1 .edit")
    },
    {
        "popup": document.querySelector(".my-account-popup.shipping"),
        "button": document.querySelector(".woocommerce-Addresses .u-column2 .edit")
    },
];

popups.forEach(item => {
    if (item.popup && item.button) {
        item.button.addEventListener('click', (event) => {
            event.preventDefault();
            item.popup.classList.add("show");
        });
    }
})

// CLOSE POPUP

window.onclick = function(event) {
    if (event.target.classList.contains("my-account-popup")) {
        // grab the close button and check visibility
        const closeBtn = document.querySelector('.close-popup');
        const isVisible = closeBtn && closeBtn.offsetParent !== null;
        if (isVisible) {
            event.target.classList.remove("show");
        }
    }
};


const buttonsClosePopup = document.querySelectorAll('.close-popup, .button-close');
buttonsClosePopup.forEach((button) => {
    button.addEventListener('click', () => {
        document.querySelector('.my-account-popup.show').classList.remove("show");
    });
});

});