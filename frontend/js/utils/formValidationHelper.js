// ============================================================
// FORM VALIDATION HELPER
// Validates all applicable form fields and highlights invalid
// fields simultaneously.
// ============================================================

export function validateFormFields(form) {

    const fields = [
        ...form.querySelectorAll("input, select, textarea")
    ];

    console.log("Fields being validated:", fields);

    const invalidFields = fields.filter(field =>
        field.willValidate && !field.validity.valid
    );

    console.log("Invalid fields:", invalidFields);

    // Update visual validation indicators.
    fields.forEach(field => {

        const isInvalid =
            invalidFields.includes(field);

        field.classList.toggle("invalid", isInvalid);

        if (isInvalid) {
            field.setAttribute("aria-invalid", "true");
        } else {
            field.removeAttribute("aria-invalid");
        }
    });

    return invalidFields;
}


// ============================================================
// CLEAR FIELD VALIDATION
// Removes invalid styling when a field is corrected.
// ============================================================

export function clearFieldValidation(form) {

    function clearInvalidField(event) {

        const field = event.target;

        if (
            !field.matches("input, select, textarea") ||
            !field.classList.contains("invalid")
        ) {
            return;
        }

        if (field.validity.valid) {
            field.classList.remove("invalid");
            field.removeAttribute("aria-invalid");
        }
    }

    form.addEventListener("input", clearInvalidField);
    form.addEventListener("change", clearInvalidField);
}