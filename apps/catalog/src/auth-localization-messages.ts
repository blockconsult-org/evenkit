import type { LocaleMessages } from "@evenkit/ui";

export const authLocalizationMessages: Record<"en" | "de" | "ar", LocaleMessages> = {
  en: {},
  de: {
    common: { required: "Erforderlich", optional: "Optional" },
    passwordField: { showLabel: "Passwort anzeigen", hideLabel: "Passwort verbergen" },
    auth: {
      email: "E-Mail-Adresse", password: "Passwort", confirmPassword: "Passwort bestätigen", showConfirmPassword: "Bestätigung anzeigen", hideConfirmPassword: "Bestätigung verbergen", cancelRequest: "Anfrage abbrechen",
      requiredEmail: "Geben Sie Ihre E-Mail-Adresse ein.", invalidEmail: "Geben Sie eine gültige E-Mail-Adresse ein.", requiredLoginPassword: "Geben Sie Ihr Passwort ein.", requiredPassword: "Geben Sie ein Passwort ein.", requiredConfirmation: "Bestätigen Sie Ihr Passwort.", passwordMismatch: "Die Passwörter müssen übereinstimmen.", requestFailed: "Die Anfrage konnte nicht abgeschlossen werden. Bitte erneut versuchen.", cancelled: "Anfrage abgebrochen. Sie können es erneut versuchen.",
      loginTitle: "Anmelden", loginDescription: "Geben Sie Ihre E-Mail-Adresse und Ihr Passwort ein.", loginForm: "Anmeldung", loginSubmit: "Anmelden", loginSuccess: "Anmeldung abgeschlossen.",
      signupTitle: "Konto erstellen", signupDescription: "Verwenden Sie Ihre E-Mail-Adresse und wählen Sie ein Passwort.", signupForm: "Konto erstellen", signupSubmit: "Konto erstellen",
      resetTitle: "Passwort zurücksetzen", resetDescription: "Fordern Sie eine Anleitung zum Zurücksetzen an.", resetForm: "Passwort zurücksetzen", resetSubmit: "Anleitung anfordern", resetSuccess: "Falls ein Konto zu dieser E-Mail-Adresse existiert, erhalten Sie eine Anleitung zum Zurücksetzen.",
      newPasswordTitle: "Neues Passwort wählen", newPasswordDescription: "Wählen Sie ein Passwort für Ihr Konto.", newPasswordForm: "Neues Passwort wählen", newPasswordSubmit: "Passwort aktualisieren", newPasswordSuccess: "Ihr Passwort wurde aktualisiert.", expiredRecovery: "Dieser Link ist abgelaufen. Fordern Sie einen neuen Link an.", invalidRecovery: "Dieser Link ist ungültig. Fordern Sie einen neuen Link an.",
    },
  },
  ar: {
    common: { required: "مطلوب", optional: "اختياري" },
    passwordField: { showLabel: "إظهار كلمة المرور", hideLabel: "إخفاء كلمة المرور" },
    auth: {
      email: "البريد الإلكتروني", password: "كلمة المرور", confirmPassword: "تأكيد كلمة المرور", showConfirmPassword: "إظهار التأكيد", hideConfirmPassword: "إخفاء التأكيد", cancelRequest: "إلغاء الطلب",
      requiredEmail: "أدخل بريدك الإلكتروني.", invalidEmail: "أدخل بريدًا إلكترونيًا صالحًا.", requiredLoginPassword: "أدخل كلمة المرور.", requiredPassword: "أدخل كلمة مرور.", requiredConfirmation: "أكد كلمة المرور.", passwordMismatch: "يجب أن تتطابق كلمتا المرور.", requestFailed: "تعذر إكمال الطلب. حاول مرة أخرى.", cancelled: "تم إلغاء الطلب. يمكنك المحاولة مرة أخرى.",
      loginTitle: "تسجيل الدخول", loginDescription: "أدخل بريدك الإلكتروني وكلمة المرور للمتابعة.", loginForm: "تسجيل الدخول", loginSubmit: "تسجيل الدخول", loginSuccess: "اكتمل تسجيل الدخول.",
      signupTitle: "إنشاء حساب", signupDescription: "استخدم بريدك الإلكتروني واختر كلمة مرور.", signupForm: "إنشاء حساب", signupSubmit: "إنشاء حساب",
      resetTitle: "إعادة تعيين كلمة المرور", resetDescription: "أدخل بريدك الإلكتروني لطلب التعليمات.", resetForm: "إعادة تعيين كلمة المرور", resetSubmit: "طلب التعليمات", resetSuccess: "إذا كان هناك حساب مطابق لهذا البريد الإلكتروني، فستصلك تعليمات إعادة التعيين.",
      newPasswordTitle: "اختيار كلمة مرور جديدة", newPasswordDescription: "اختر كلمة مرور لحسابك.", newPasswordForm: "اختيار كلمة مرور جديدة", newPasswordSubmit: "تحديث كلمة المرور", newPasswordSuccess: "تم تحديث كلمة المرور.", expiredRecovery: "انتهت صلاحية هذا الرابط. اطلب رابطًا جديدًا للمتابعة.", invalidRecovery: "هذا الرابط غير صالح. اطلب رابطًا جديدًا للمتابعة.",
    },
  },
};
