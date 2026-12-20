from django.shortcuts import render
from django.http import HttpResponse, JsonResponse
import json, numpy as np
from .registry import METHODS, ODES
from django.views.decorators.csrf import ensure_csrf_cookie
from .odes import PolynomialForcing, TrigonometricForcing, ExponentialForcing
from .solver import calculate_state_at
from .taylor import taylor_polynomial, TaylorError
from numbers import Real
import math
import logging

logger = logging.getLogger(__name__)

FORCING_FUNCTIONS = {
    "polynomial": PolynomialForcing,
    "trigonometric": TrigonometricForcing,
    "exponential": ExponentialForcing,
}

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
        forcing_data = data.get("forcing")

        forcing = None

        if ode_name == "second-order-linear":
            forcing_data = data["forcing"]

            forcing_type = forcing_data["type"]
            forcing_parameters = forcing_data["parameters"]

            if forcing_type not in FORCING_FUNCTIONS:
                raise ValueError("Unknown forcing function.")

            forcing = FORCING_FUNCTIONS[forcing_type](forcing_parameters)

        # Validate ODE and method identifiers
        if ode_name not in ODES:
            raise ValueError("Unknown ODE.")

        if method_name not in METHODS:
            raise ValueError("Unknown numerical method.")

        # Construct the ODE and select the numerical method
        if not isinstance(parameters, dict):
            raise ValueError("Parameters must be an object.")

        ode_class = ODES[ode_name]
        if ode_name == "second-order-linear":
            ode = ode_class(parameters, forcing=forcing)
        else:
            ode = ode_class(parameters)
        method = METHODS[method_name]

        # Validate ODE-specific parameters
        if set(parameters) != ode_class.parameter_names:
            raise ValueError("Invalid ODE parameters.")

        if isinstance(initial_y, list):
            initial_y = np.asarray(initial_y, dtype=float)

        # Calculate solution
        points = method(
            ode.derivative,
            initial_x,
            initial_y,
            step_size,
            x_end
        )

        # Convert NumPy arrays into JSON-compatible lists
        points = [
            (x, y.tolist() if isinstance(y, np.ndarray) else y)
            for x, y in points
        ]

        return JsonResponse({"points": points})

    except (json.JSONDecodeError, KeyError, TypeError, ValueError) as e:
        return JsonResponse({"error": str(e)}, status=400)

    except ZeroDivisionError:
        return JsonResponse(
            {"error": "The ODE is undefined at a point in the integration interval."},
            status=400
        )

    except Exception:
        logger.exception("Unexpected error in API calculation.")
        return JsonResponse(
            {"error": "An unexpected server error occurred."},
            status=500
        )


def api_taylor(request):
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
        x0 = data["x0"]
        degree = data["degree"]
        forcing_data = data.get("forcing")

        # Validate ODE and method identifiers
        if ode_name not in ODES:
            raise ValueError("Unknown ODE.")

        if method_name not in METHODS:
            raise ValueError("Unknown numerical method.")

        if not isinstance(parameters, dict):
            raise ValueError("Parameters must be an object.")

        # Construct forcing function if required
        forcing = None

        if ode_name == "second-order-linear":
            forcing_data = data["forcing"]

            forcing_type = forcing_data["type"]
            forcing_parameters = forcing_data["parameters"]

            if forcing_type not in FORCING_FUNCTIONS:
                raise ValueError("Unknown forcing function.")

            forcing = FORCING_FUNCTIONS[forcing_type](
                forcing_parameters
            )

        # Construct ODE and select numerical method
        ode_class = ODES[ode_name]

        if ode_name == "second-order-linear":
            ode = ode_class(parameters, forcing=forcing)
        else:
            ode = ode_class(parameters)

        method = METHODS[method_name]

        # Validate ODE-specific parameters
        if set(parameters) != ode_class.parameter_names:
            raise ValueError("Invalid ODE parameters.")

        if isinstance(initial_y, list):
            initial_y = np.asarray(initial_y, dtype=float)

        # Validate Taylor parameters
        for name, value in (
            ("Initial x", initial_x),
            ("Final x", x_end),
            ("Expansion centre", x0),
        ):
            if isinstance(value, bool) or not isinstance(value, Real):
                raise ValueError(f"{name} must be a real number.")

            if not math.isfinite(value):
                raise ValueError(f"{name} must be finite.")

        # Validate expansion centre against IVP interval
        if x0 < initial_x or x0 > x_end:
            raise ValueError(
                "Expansion centre must lie within the IVP interval."
            )

        # Calculate numerical state at expansion centre
        state = calculate_state_at(
            ode.derivative,
            initial_x,
            initial_y,
            step_size,
            x0,
            method,
        )

        # Calculate Taylor coefficients
        coefficients = taylor_polynomial(
            ode,
            x0,
            state.tolist() if isinstance(state, np.ndarray) else state,
            degree,
        )

        return JsonResponse({
            "x0": x0,
            "degree": degree,
            "coefficients": coefficients,
        })

    except (json.JSONDecodeError, KeyError, TypeError, ValueError) as e:
        return JsonResponse({"error": str(e)}, status=400)

    except TaylorError as e:
        return JsonResponse({"error": str(e)}, status=400)

    except ZeroDivisionError:
        return JsonResponse(
            {"error": "The ODE is undefined at a point in the integration interval."},
            status=400
        )

    except Exception:
        logger.exception("Unexpected error in Taylor calculation.")
        return JsonResponse(
            {"error": "An unexpected server error occurred."},
            status=500
        )
