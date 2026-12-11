import numpy as np
from math import log

class ODE:
    parameter_names = set()

    def __init__(self, parameters=None):
        parameters = parameters or {}
        self.set_parameters(parameters)

    def set_parameters(self, parameters):
        if set(parameters.keys()) != self.parameter_names:
            raise ValueError(
                f"Expected parameters {self.parameter_names}, "
                f"got {set(parameters.keys())}"
            )

        self.parameters = parameters.copy()

    def set_parameter(self, name, value):
        if name not in self.parameter_names:
            raise ValueError(f"Unknown parameter: {name}")

        self.parameters[name] = value

    def derivative(self, x, y):
        raise NotImplementedError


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


class ReciprocalODE(ODE):
    parameter_names = set()

    def derivative(self, x, y):
        return 1 / x


class HarmonicOscillatorODE(ODE):
    parameter_names = set()

    def derivative(self, x, y):
        return np.array([y[1], -y[0]])