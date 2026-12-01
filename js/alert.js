// Pre-select service package from URL query param (?service=...)
document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const serviceParam = params.get("service");
  const select = document.getElementById("service-package");
  if (serviceParam && select) {
    for (const option of select.options) {
      if (option.value === serviceParam) {
        select.value = serviceParam;
        break;
      }
    }
  }

  const bookingForm = document.getElementById("bookingForm");
  const successBanner = document.getElementById("bookingSuccess");
  if (bookingForm) {
    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (successBanner) {
        successBanner.classList.remove("d-none");
        successBanner.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      bookingForm.reset();
    });
  }
});

function bookService() {
  const successBanner = document.getElementById("bookingSuccess");
  if (successBanner) {
    successBanner.classList.remove("d-none");
  }
}
