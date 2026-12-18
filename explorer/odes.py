import numpy as np
from math import isfinite
from .taylor import TaylorSeries, TaylorSingularityError, log, cos, sin, exp
from numbers import Real

class ODE:
    parameter_names = set()

    def __init__(self, parameters=None):
        self.replace_parameters(parameters or {})

    def replace_parameters(self, parameters):
        if set(parameters.keys()) != self.parameter_names:
            raise ValueError(
                f"Expected parameters {self.parameter_names}, "
                f"got {set(parameters.keys())}"
            )

        new_parameters = parameters.copy()
        self._validate_parameters(new_parameters)
        self.parameters = new_parameters

    def update_parameter(self, name, value):
        if name not in self.parameter_names:
            raise ValueError(f"Unknown parameter: {name}")

        new_parameters = self.parameters.copy()
        new_parameters[name] = value
        self.replace_parameters(new_parameters)

    def derivative(self, x, y):
        raise NotImplementedError

    def _validate_parameters(self, parameters):
        for name, value in parameters.items():
            if isinstance(value, bool) or not isinstance(value, Real):
                raise ValueError(f"Parameter {name} must be numeric.")
            if not isfinite(value):
                raise ValueError(f"Parameter {name} must be finite.")

    def validate_taylor_center(self, x0):
        """Validate whether a Taylor expansion can be centred at x0."""
        pass


class ExponentialODE(ODE):
    parameter_names = {"k"}

    def derivative(self, x, y):
        return self.parameters["k"] * y


class LogisticODE(ODE):
    parameter_names = {"r", "K"}

    def derivative(self, x, y):
        r = self.parameters["r"]
        K = self.parameters["K"]
        return r * y * (1 - y / K)

    def _validate_parameters(self, parameters):
        super()._validate_parameters(parameters)
        
        if not isfinite(parameters["K"]) or parameters["K"] <= 0:
            raise ValueError("Carrying capacity K must be finite and positive.")


class NewtonODE(ODE):
    parameter_names = {"k", "T_a"}

    def derivative(self, x, y):
        k = self.parameters["k"]
        T_a = self.parameters["T_a"]
        return -k * (y - T_a)


class QuadraticODE(ODE):
    parameter_names = set()

    def derivative(self, x, y):
        return y ** 2


class GompertzODE(ODE):
    parameter_names = {"r", "K"}

    def derivative(self, x, y):
        r = self.parameters["r"]
        K = self.parameters["K"]
        return r * y * log(K / y)

    def _validate_parameters(self, parameters):
        super()._validate_parameters(parameters)

        if not isfinite(parameters["K"]) or parameters["K"] <= 0:
            raise ValueError("Carrying capacity K must be finite and positive.")


class ReciprocalODE(ODE):
    parameter_names = set()

    def derivative(self, x, y):
        return 1 / x

    def validate_taylor_center(self, x0):
        if x0 == 0:
            raise TaylorSingularityError(
                "The reciprocal ODE is singular at x = 0."
            )


# First-order ODEs end above, second-order ODEs start below


class ForcingFunction:
    parameter_names = set()

    def __init__(self, parameters=None):
        parameters = parameters or {}
        self.replace_parameters(parameters)

    def replace_parameters(self, parameters):
        if set(parameters.keys()) != self.parameter_names:
            raise ValueError(
                f"Expected parameters {self.parameter_names}, "
                f"got {set(parameters.keys())}"
            )

        self.parameters = parameters.copy()

    def evaluate(self, x):
        raise NotImplementedError


class PolynomialForcing(ForcingFunction):
    parameter_names = {"p", "q", "r"}

    def evaluate(self, x):
        p, q, r = (
            self.parameters["p"],
            self.parameters["q"],
            self.parameters["r"],
        )

        return p * x**2 + q * x + r


class TrigonometricForcing(ForcingFunction):
    parameter_names = {"p", "q", "r"}

    def evaluate(self, x):
        p, q, r = (
            self.parameters["p"],
            self.parameters["q"],
            self.parameters["r"],
        )

        return p * cos(r * x) + q * sin(r * x)


class ExponentialForcing(ForcingFunction):
    parameter_names = {"A", "k"}

    def evaluate(self, x):
        A, k = (
            self.parameters["A"],
            self.parameters["k"],
        )

        return A * exp(k * x)


class SecondOrderLinearODE(ODE):
    parameter_names = {"a", "b", "c"}

    def __init__(self, parameters=None, forcing=None):
        super().__init__(parameters)

        a, b, c = (
            self.parameters["a"],
            self.parameters["b"],
            self.parameters["c"],
        )

        if not all(isfinite(value) for value in (a, b, c)):
            raise ValueError("Coefficients must be finite.")

        if a == 0:
            raise ValueError("Coefficient a cannot be zero.")

        if not isinstance(forcing, ForcingFunction):
            raise ValueError("A valid forcing function is required.")

        self.forcing = forcing

    def derivative(self, x, y):
        position, velocity = y

        acceleration = (
            self.forcing.evaluate(x)
            - self.parameters["b"] * velocity
            - self.parameters["c"] * position
        ) / self.parameters["a"]

        if isinstance(position, TaylorSeries):
            return np.array([velocity, acceleration], dtype=object)

        return np.array([velocity, acceleration])

class BesselODE(ODE):
    parameter_names = {"nu"}

    def __init__(self, parameters=None):
        super().__init__(parameters)

        if not isfinite(self.parameters["nu"]):
            raise ValueError("Bessel order must be finite.")

    def derivative(self, x, y):
        if x == 0:
            raise ValueError("Bessel's equation is singular at x = 0.")

        position, velocity = y
        nu = self.parameters["nu"]

        acceleration = (
            -velocity / x
            - (1 - nu**2 / x**2) * position
        )

        if isinstance(position, TaylorSeries):
            return np.array([velocity, acceleration], dtype=object)

        return np.array([velocity, acceleration])

    def validate_taylor_center(self, x0):
        if x0 == 0:
            raise TaylorSingularityError(
                "Bessel's equation is singular at x = 0."
            )