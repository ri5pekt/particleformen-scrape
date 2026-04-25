window.addEventListener("load", () => {
    const buttonVerify = document.querySelector(".button-verify");

    if (buttonVerify) {
        const urlParams = new URLSearchParams(window.location.search);
        const getCode = urlParams.get("code");
        const getEmail = urlParams.get("email");

        buttonVerify.addEventListener("click", (event) => {
            event.preventDefault();

            const action = "check_verification_code";

            document.querySelector(".login_error_message").classList.remove("blue");
            document.querySelector(".login_error_message").innerHTML = "";
            document.querySelector(".login_error_message").style.display = "none";

            let code = [...document.querySelectorAll(".code-input")].reduce(
                (accumulator, currentValue) => accumulator + currentValue.value,
                "",
            );
            let email = getCode && getEmail ? getEmail : document.querySelector("#verification #email").value;

            let data = "action=" + action + "&code=" + code + "&email=" + email + "&verify=true";

            let http = new XMLHttpRequest();

            http.onloadstart = function () {
                buttonVerify.classList.toggle("active");
                buttonVerify.setAttribute("disabled", "disabled");
            };

            http.onreadystatechange = function () {
                if (this.readyState == 4 && this.status == 200) {
                    buttonVerify.classList.toggle("active");
                    buttonVerify.removeAttribute("disabled");

                    let json = JSON.parse(this.response);

                    if (!json.data) {
                        console.log(json.data.error);
                        return;
                    }

                    if (json.data.success) {
                        fireWunderkindLogin(email);
                        buttonVerify.classList.add("finished");
                        setTimeout(function () {
                            buttonVerify.classList.remove("finished");
                            buttonVerify.classList.add("active");
                        }, 2000);
                        //location.reload();
                        reloadWithParams("after_login", 1);
                    } else {
                        document.querySelector(".login_error_message").innerHTML = json.data.error;
                        document.querySelector(".login_error_message").style.display = "block";
                        buttonVerify.classList.remove("finished");
                    }
                }
            };

            http.open("POST", "/wp-content/plugins/woocommerce-my-account/app/LoginAjax.php", true);
            http.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
            http.send(data);
        });

        if (getCode && getEmail) {
            document.querySelector("#login").classList.add("hide");
            document.querySelector("#verification").classList.add("show");

            const codeInputs = document.querySelectorAll(".code-input");
            codeInputs.forEach((item, index) => {
                item.value = getCode[index];
            });
            buttonVerify.click();
        }
    }
});

function reloadWithParams(param, value) {
    var currentUrl = window.location.href;
    var newUrl = new URL(currentUrl);
    newUrl.searchParams.set(param, value);
    window.location.href = newUrl.toString();
}

function fireWunderkindLogin(email) {
    if (!email) return;
    try {
        var wkndSDK = window.wunderkind && window.wunderkind.sdk && window.wunderkind.sdk.events;
        if (wkndSDK && wkndSDK.logIn) {
            wkndSDK.logIn({
                email: email,
                source: "LoggedIn",
            });
        }
    } catch (e) {
        console.error("Wunderkind logIn error:", e);
    }
}
