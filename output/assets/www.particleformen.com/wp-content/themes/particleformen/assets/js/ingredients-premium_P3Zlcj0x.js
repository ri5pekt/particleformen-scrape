document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".block .title").forEach((title, index) => {
        const list = title.nextElementSibling;
        const plusIcon = title.querySelector(".plus");

        // ✅ Hide ingredients list initially, except the first block
        if (index === 0) {
            title.classList.add("active");
            list.style.maxHeight = list.scrollHeight + "px";
            plusIcon.classList.add("active"); // Add active class when default open
        } else {
            list.style.maxHeight = "0px";
            list.style.overflow = "hidden";
        }

        plusIcon.style.transition = "all 0.3s ease";

        title.addEventListener("click", function () {
            const isOpen = title.classList.contains("active");

            // Close all other open lists
            document.querySelectorAll(".block .title").forEach(otherTitle => {
                if (otherTitle !== title) {
                    otherTitle.classList.remove("active");
                    otherTitle.setAttribute("aria-expanded", "false");
                    otherTitle.nextElementSibling.style.maxHeight = "0px";
                    const otherPlusIcon = otherTitle.querySelector(".plus");
                    if (otherPlusIcon) {
                        otherPlusIcon.classList.remove("active");
                    }
                }
            });

            if (isOpen) {
                title.classList.remove("active");
                title.setAttribute("aria-expanded", "false");
                list.style.maxHeight = "0px";
                plusIcon.classList.remove("active");
            } else {
                title.classList.add("active");
                title.setAttribute("aria-expanded", "true");
                list.style.maxHeight = list.scrollHeight + "px";
                plusIcon.classList.add("active");
            }
        });
    });
});
