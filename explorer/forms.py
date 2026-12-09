from django import forms
from .constants import METHOD_CHOICES, ODE_CHOICES, EXPONENTIAL_GROWTH, LOGISTIC_GROWTH, NEWTONS_LAW_OF_COOLING

class ODEForm(forms.Form):
    ode = forms.TypedChoiceField(choices=ODE_CHOICES, coerce=int)
    method = forms.TypedChoiceField(choices=METHOD_CHOICES, coerce=int)

    k = forms.FloatField(required=False)
    r = forms.FloatField(required=False)
    K = forms.FloatField(required=False)
    k_2 = forms.FloatField(required=False)
    T_a = forms.FloatField(required=False)

    x0 = forms.FloatField()
    y0 = forms.FloatField()
    step_size = forms.FloatField(min_value=0.001, max_value=1)
    x_end = forms.FloatField()

    def clean(self):
        cleaned_data = super().clean()

        ode = cleaned_data.get("ode")

        if ode == EXPONENTIAL_GROWTH:
            if cleaned_data.get("k") is None:
                self.add_error("k", "This parameter is required.")

        elif ode == LOGISTIC_GROWTH:
            for field in ("r", "K"):
                if cleaned_data.get(field) is None:
                    self.add_error(field, "This parameter is required.")

        elif ode == NEWTONS_LAW_OF_COOLING:
                for field in ("k_2", "T_a"):
                    if cleaned_data.get(field) is None:
                        self.add_error(field, "This parameter is required.")

        return cleaned_data