
import * as yup from "yup";
import RegisterValidation from "./RegisterValidation";

const CenterValidation = RegisterValidation.shape({
    email: yup
        .string()
        .required("Email is required")
        .matches(
            /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.com$/,
            "Email must end with .com"
        ),

    crNumber: yup
        .string()
        .trim()
        .required("CR Number is required")
        .matches(/^[0-9]+$/, "CR Number must contain numbers only")
        .length(7, "CR Number must be exactly 7 digits"),

    phone: yup
        .string()
        .required("Phone number is required")
        .matches(/^(24|9|7)[0-9]*$/, "Phone number must start with 24, 9, or 7")
        .length(8, "Phone number must be exactly 8 digits"),
});

export default CenterValidation;

