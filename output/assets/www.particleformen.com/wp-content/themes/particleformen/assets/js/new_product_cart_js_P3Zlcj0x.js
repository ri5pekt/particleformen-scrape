jQuery(document).ready(function ($) {
    var selectedProduct = 1; // Default to the first product
    var activatedGifts = 0;

    // Define the maximum number of gifts to activate for each product
    var maxGifts = [4, 3, 2, 1]; // Adjust the numbers according to your requirements

    function updateGifts() {
        // 1) read the selected pack size
        var selectedQty = parseInt($(".price-option.selected-product").attr("qty"), 10) || 0;

        // 2) find the largest pack size across all options
        var allQty = $(".price-option")
            .map(function () {
                return parseInt($(this).attr("qty"), 10) || 0;
            })
            .get();
        var maxQty = Math.max.apply(null, allQty);

        // 3) update the “gifts unlocked” text
        $(".green-bottom-block .second").text("gifts unlocked: " + selectedQty + "/" + maxQty);
    }

    // ============================== Saving Block Function =========================================
    function updateSavings() {
        var originalPrice = parseFloat($(".price-option.selected-product").data("original-price"));
        var discountedPrice = parseFloat($(".price-option.selected-product").data("discounted-price"));
        var quantity = parseInt($(".price-option.selected-product").attr("qty"), 10); // Use attr to fetch the qty attribute

        if (!isNaN(originalPrice) && !isNaN(discountedPrice) && !isNaN(quantity) && quantity > 0) {
            // Calculate the total savings for the given quantity of items
            var totalSavings = (originalPrice - discountedPrice) * quantity;
            totalSavings = totalSavings.toFixed(); // Rounds to two decimal places for precision

            // Update the savings amount text
            $(".green-bottom-block .savings-amount").text(totalSavings); // Prefix with $ for currency

            // Adjust visibility based on totalSavings
            $(".green-bottom-block .first").css("visibility", totalSavings <= 0 ? "hidden" : "visible");
        } else {
            console.error("Invalid price data or quantity:", { originalPrice, discountedPrice, quantity });
            $(".green-bottom-block .first").text("Error calculating savings");
        }
    }

    // ============== Function to handle the product selection change ==========
    $(".price-option").click(function (e) {
        // Remove the active class from all price options
        e.preventDefault();
        $(".price-option").removeClass("active");

        // Add the active class to the clicked price option
        $(this).addClass("active");

        // Remove the selected-product class from all price options
        $(".price-option").removeClass("selected-product");

        // Add the selected-product class to the clicked price option's container
        $(this).addClass("selected-product");

        // Determine the selected product based on its position in the list
        selectedProduct = $(".price-option").index(this) + 1;

        // Update the number of activated giftss
        updateGifts();
        updateSavings();

        // 1. figure out what the max pack size is
        var qtyOptions = $(".price-option")
            .map(function () {
                return parseInt($(this).attr("qty"), 10);
            })
            .get();
        var maxQty = Math.max.apply(null, qtyOptions);

        // 2. how many units the customer clicked
        var qtySelected = parseInt($(this).attr("qty"), 10);

        // 3. loop through each gift block
        $(".sale-info-blocks .block").each(function () {
            var $blk = $(this);
            var $inactive = $blk.find(".inactive-overlay");
            var $active = $blk.find(".active-overlay");

            // shipping block has no inactive-overlay ⇒ always show
            if (!$inactive.length) {
                $blk.show();
                return;
            }

            // read the threshold number out of "2+Bottles", "3+Bottles"
            var threshold = parseInt($inactive.find("p").text(), 10);

            // if threshold > your max pack size ⇒ drop the entire block
            if (threshold > maxQty) {
                $blk.hide();
                return;
            }

            // otherwise show it…
            $blk.show();

            // …and lock/unlock based on selected qty
            if (qtySelected >= threshold) {
                $inactive.hide();
                $active.show();
            } else {
                $inactive.show();
                $active.hide();
            }
        });

        $(".radio").removeClass("active");
        $(this).find(".radio").addClass("active");
        $(".radio").each(function () {
            var isChecked = $(this).hasClass("active");
            $(this).find(".checked").toggle(isChecked);
            $(this).find(".unchecked").toggle(!isChecked);
        });

        var qty = $(this).attr("qty");
        var discounted_price = $(this).attr("data-discounted-price");

        var form = $(this).closest("form");
        $("input[name='quantity']", form).val(qty);
        if (discounted_price) {
            $("input[name='custom_price']", form).val(discounted_price);
        }
    });

    // Initial call to update gifts based on the default selected product
    updateGifts();

    // Simulate a click on the first product to make it active by default
    $(".price-option:first").trigger("click");

    // Trigger the update on initial load
    $(".price-option:first").click();
});

jQuery(document).ready(function ($) {
    $(".one-time-select-item").on("click", function (e) {
        e.preventDefault();
        $this = $(this);
        $this.addClass("active").siblings(".one-time-select-item").removeClass("active");

        if ($this.data("price")) {
            let newPrice = $this.data("price"),
                $closestDelivery = $this.closest(".delivery"),
                $priceElement = $closestDelivery.find(".woocommerce-Price-amount bdi");

            // Replace the price while keeping the currency symbol
            let currencySymbol = $priceElement.find(".woocommerce-Price-currencySymbol").html();
            $priceElement.html(`<span class="woocommerce-Price-currencySymbol">${currencySymbol}</span>${newPrice}`);
        }

        $form = $this.closest("form");
        $form.find("input[name=quantity]").attr("value", $this.data("qty"));
        $form.find(".btn").removeClass("inactive");
    });
});
