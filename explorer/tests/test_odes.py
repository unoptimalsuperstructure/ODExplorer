import numpy as np
import pytest
from math import pi, log

from ..odes import (
    ExponentialODE,
    LogisticODE,
    NewtonODE,
    QuadraticODE,
    GompertzODE,
    ReciprocalODE,
    PolynomialForcing,
    TrigonometricForcing,
    ExponentialForcing,
    SecondOrderLinearODE,
    BesselODE,
)


@pytest.mark.parametrize("ode_class", [LogisticODE, GompertzODE])
@pytest.mark.parametrize("K", [0, -2, "lagrange", np.inf, -np.inf, np.nan])
def test_invalid_carrying_capacity(ode_class, K):
    with pytest.raises(ValueError):
        ode_class({"r": 2, "K": K})


def test_invalid_parameter_names():
    with pytest.raises(ValueError):
        ExponentialODE({})

    with pytest.raises(ValueError):
        ExponentialODE({"k": 2, "extra": 3})


@pytest.mark.parametrize("a", [0, np.inf, -np.inf, np.nan])
def test_invalid_second_order_coefficient_a(a):
    forcing = PolynomialForcing({"p": 0, "q": 0, "r": 1})

    with pytest.raises(ValueError):
        SecondOrderLinearODE(
            {"a": a, "b": 1, "c": 1},
            forcing,
        )


@pytest.mark.parametrize("nu", [np.inf, -np.inf, np.nan])
def test_invalid_bessel_order(nu):
    with pytest.raises(ValueError):
        BesselODE({"nu": nu})


def test_exponential_derivative():
    ode = ExponentialODE({"k": 2})
    assert ode.derivative(0, 3) == 6


def test_logistic_derivative():
    ode = LogisticODE({"r": 2, "K": 10})
    assert ode.derivative(0, 5) == 5


def test_newton_derivative():
    ode = NewtonODE({"k": 2, "T_a": 20})
    assert ode.derivative(0, 30) == -20


def test_quadratic_derivative():
    ode = QuadraticODE()
    assert ode.derivative(0, 3) == 9


def test_gompertz_derivative():
    ode = GompertzODE({"r": 2, "K": 10})
    assert ode.derivative(0, 5) == pytest.approx(10 * log(2))


def test_reciprocal_derivative():
    ode = ReciprocalODE()
    assert ode.derivative(2, 3) == 0.5


def test_exponential_derivative():
    ode = ExponentialODE({"k": 2})
    assert ode.derivative(0, 3) == 6


def test_logistic_derivative():
    ode = LogisticODE({"r": 2, "K": 10})
    assert ode.derivative(0, 5) == 5


def test_newton_derivative():
    ode = NewtonODE({"k": 2, "T_a": 20})
    assert ode.derivative(0, 30) == -20


def test_quadratic_derivative():
    ode = QuadraticODE()
    assert ode.derivative(0, 3) == 9


def test_gompertz_derivative():
    ode = GompertzODE({"r": 2, "K": 10})
    assert ode.derivative(0, 5) == pytest.approx(10 * log(2))


def test_reciprocal_derivative():
    ode = ReciprocalODE()
    assert ode.derivative(2, 3) == 0.5


def test_second_order_linear_derivative():
    forcing = PolynomialForcing({"p": 0, "q": 0, "r": 10})
    ode = SecondOrderLinearODE(
        {"a": 2, "b": 4, "c": 6},
        forcing,
    )

    result = ode.derivative(1, np.array([2, 3]))

    np.testing.assert_allclose(result, [3, -7])


def test_reciprocal_singularity():
    ode = ReciprocalODE()

    with pytest.raises(ZeroDivisionError):
        ode.derivative(0, 1)


def test_bessel_singularity():
    ode = BesselODE({"nu": 0.5})

    with pytest.raises(ValueError):
        ode.derivative(0, np.array([1, 1]))


def test_gompertz_zero_state():
    ode = GompertzODE({"r": 2, "K": 10})

    with pytest.raises(ZeroDivisionError):
        ode.derivative(0, 0)