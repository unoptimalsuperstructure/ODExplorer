from django.shortcuts import render
from .forms import ODEForm
from .solver import euler_method, heun_method, rk4_method
from .functions import exponential, logistic
from .constants import EULER_METHOD, HEUN_METHOD, RK4_METHOD, EXPONENTIAL_GROWTH, LOGISTIC_GROWTH

# Create your views here.
def calc(request):
    form = ODEForm()
    return render(request, 'explorer/calc.html', {"form": form})

def calc_result(request):
    points = []
    if request.method == "POST":
        form = ODEForm(request.POST)

        points = [form.errors]

        if form.is_valid():
            data = form.cleaned_data
            x0 = data["x0"]
            y0 = data["y0"]
            step_size = data["step_size"]
            x_end = data["x_end"]

            method = None

            if data["method"] == EULER_METHOD:
                method = euler_method
            elif data["method"] == HEUN_METHOD:
                method = heun_method
            elif data["method"] == RK4_METHOD:
                method = rk4_method
            
            ode = None

            if data["ode"] == EXPONENTIAL_GROWTH:
                ode = exponential(data["k"])
            elif data["ode"] == LOGISTIC_GROWTH:
                ode = logistic(data["r"], data["K"])

            points = method(ode, x0, y0, step_size, x_end)

            return render(request, "explorer/calc_result.html", {"points": points})

    else:
        form = ODEForm()

    return render(request, "explorer/calc.html", {"form": form})