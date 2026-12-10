from django.shortcuts import render
from django.http import HttpResponse, JsonResponse
import json
from .registry import METHODS, ODES
from django.views.decorators.csrf import ensure_csrf_cookie

# Create your views here.

@ensure_csrf_cookie
def csrf_token(request):
    return HttpResponse(status=204)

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

        # Construct the ODE and select the numerical method
        ode_class = ODES[ode_name]
        ode = ode_class(parameters)
        method = METHODS[method_name]

        # Validate ODE-specific parameters
        if not isinstance(parameters, dict):
            raise ValueError("Parameters must be an object.")
        
        if set(parameters) != ode_class.parameter_names:
            raise ValueError("Invalid ODE parameters.")

        # Calculate solution
        points = method(
            ode.derivative,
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