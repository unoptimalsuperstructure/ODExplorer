from .odes import (
    ExponentialODE,
    LogisticODE,
    NewtonODE,
    QuadraticODE,
    GompertzODE,
    ReciprocalODE,
    HarmonicOscillatorODE
)

from .solver import (
    euler_method,
    heun_method,
    rk4_method,
)


ODES = {
    "exponential": ExponentialODE,
    "logistic": LogisticODE,
    "newton": NewtonODE,
    "quadratic": QuadraticODE,
    "gompertz": GompertzODE,
    "reciprocal": ReciprocalODE,
    "harmonic-oscillator": HarmonicOscillatorODE
}


METHODS = {
    "euler-method": euler_method,
    "heun-method": heun_method,
    "rk4-method": rk4_method,
}