from django.shortcuts import render
from django.http import JsonResponse
from .forms import ODEForm
from .solver import euler_method, heun_method, rk4_method
from .functions import exponential, logistic, newton
from .constants import EULER_METHOD, HEUN_METHOD, RK4_METHOD, EXPONENTIAL_GROWTH, LOGISTIC_GROWTH, NEWTONS_LAW_OF_COOLING
import json
from .registry import METHODS, ODES
from django.views.decorators.csrf import ensure_csrf_cookie

# Create your views here.

@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({"detail": "CSRF cookie set"})

def api_calculate(request):
    if request.method != "POST":
        return JsonResponse(
            {"error": "Only POST requests are allowed."},
            status=405
        )

    try:
        data = json.loads(request.body)

        # Extract request data
        ode_name = data["ode"]
        method_name = data["method"]
        initial_x = data["initial_x"]
        initial_y = data["initial_y"]
        step_size = data["step_size"]
        x_end = data["x_end"]
        parameters = data["parameters"]

        # Validate ODE and method identifiers
        if ode_name not in ODES:
            raise ValueError("Unknown ODE.")

        if method_name not in METHODS:
            raise ValueError("Unknown numerical method.")

        # Validate ODE-specific parameters
        ode_config = ODES[ode_name]

        if not isinstance(parameters, dict):
            raise ValueError("Parameters must be an object.")

        if parameters and set(parameters) != ode_config["parameters"]:
            raise ValueError("Invalid ODE parameters.")

        # Construct the ODE and select the numerical method
        ode = ode_config["factory"](**parameters)
        method = METHODS[method_name]

        # Calculate solution
        points = method(
            ode,
            initial_x,
            initial_y,
            step_size,
            x_end
        )

        return JsonResponse({"points": points})

    except (json.JSONDecodeError, KeyError, TypeError, ValueError) as e:
        return JsonResponse({"error": str(e)}, status=400)

    except ZeroDivisionError:
        return JsonResponse(
            {"error": "The ODE is undefined at a point in the integration interval."},
            status=400
        )

@ensure_csrf_cookie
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
            elif data["ode"] == NEWTONS_LAW_OF_COOLING:
                ode = newton(data["k_2"], data["T_a"])

            try:
                points = method(ode, x0, y0, step_size, x_end)
                return render(request, "explorer/calc_result.html", {"points": points})
            except ValueError as e:
                return JsonResponse({"error": str(e)}, status=400)

    else:
        form = ODEForm()

    return render(request, "explorer/calc.html", {"form": form})