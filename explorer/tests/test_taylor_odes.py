import math

import numpy as np
import pytest

from explorer.odes import (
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
from explorer.taylor import TaylorSeries


DEGREE = 4


def variable(value=0.0):
    return TaylorSeries.variable(value, DEGREE)


def assert_series(actual, expected):
    assert isinstance(actual, TaylorSeries)
    assert actual.coefficients == pytest.approx(expected)


# First-order ODEs

def test_exponential_ode_taylor_input():
    ode = ExponentialODE({"k": 2})
    x = variable()
    y = TaylorSeries.constant(3, DEGREE)

    result = ode.derivative(x, y)

    assert_series(result, [6, 0, 0, 0, 0])


def test_logistic_ode_taylor_input():
    ode = LogisticODE({"r": 1, "K": 100})
    x = variable()
    y = variable(50)

    result = ode.derivative(x, y)

    # y = 50 + t
    # y(1 - y/100) = 25 - 0.01t²
    assert_series(result, [25, 0, -0.01, 0, 0])


def test_newton_ode_taylor_input():
    ode = NewtonODE({"k": 2, "T_a": 20})
    x = variable()
    y = variable(30)

    result = ode.derivative(x, y)

    assert_series(result, [-20, -2, 0, 0, 0])


def test_quadratic_ode_taylor_input():
    ode = QuadraticODE()
    x = variable()
    y = variable(2)

    result = ode.derivative(x, y)

    # (2 + t)^2 = 4 + 4t + t²
    assert_series(result, [4, 4, 1, 0, 0])


def test_gompertz_ode_taylor_input():
    ode = GompertzODE({"r": 1, "K": 100})
    x = variable()
    y = TaylorSeries.constant(50, DEGREE)

    result = ode.derivative(x, y)

    assert_series(result, [50 * math.log(2), 0, 0, 0, 0])


def test_reciprocal_ode_taylor_input():
    ode = ReciprocalODE()
    x = variable(2)
    y = TaylorSeries.constant(1, DEGREE)

    result = ode.derivative(x, y)

    assert_series(
        result,
        [1 / 2, -1 / 4, 1 / 8, -1 / 16, 1 / 32],
    )


# Second-order ODEs

@pytest.mark.parametrize(
    "forcing",
    [
        PolynomialForcing({"p": 1, "q": 0, "r": 0}),
        TrigonometricForcing({"p": 1, "q": 1, "r": 1}),
        ExponentialForcing({"A": 1, "k": 1}),
    ],
)
def test_second_order_linear_taylor_input(forcing):
    ode = SecondOrderLinearODE(
        {"a": 1, "b": 0, "c": 1},
        forcing,
    )

    x = variable(1)
    y = variable(2)
    velocity = variable(3)

    result = ode.derivative(x, np.array([y, velocity], dtype=object))

    assert isinstance(result, np.ndarray)
    assert result.dtype == object
    assert isinstance(result[0], TaylorSeries)
    assert isinstance(result[1], TaylorSeries)

    assert_series(result[0], [3, 1, 0, 0, 0])

    # Acceleration = forcing(x) - position
    expected_acceleration = forcing.evaluate(x) - y
    assert_series(
        result[1],
        expected_acceleration.coefficients,
    )


def test_bessel_ode_taylor_input():
    ode = BesselODE({"nu": 0})

    x = variable(2)
    y = variable(3)
    velocity = variable(4)

    result = ode.derivative(x, np.array([y, velocity], dtype=object))

    assert isinstance(result, np.ndarray)
    assert result.dtype == object
    assert isinstance(result[0], TaylorSeries)
    assert isinstance(result[1], TaylorSeries)

    assert_series(result[0], [4, 1, 0, 0, 0])

    # y'' = -y'/x - y, for nu = 0
    expected_acceleration = -velocity / x - y

    assert_series(
        result[1],
        expected_acceleration.coefficients,
    )


# Ordinary numeric regression tests

def test_second_order_linear_ordinary_input():
    ode = SecondOrderLinearODE(
        {"a": 1, "b": 0, "c": 1},
        PolynomialForcing({"p": 1, "q": 0, "r": 0}),
    )

    result = ode.derivative(2.0, np.array([3.0, 4.0]))

    assert result.dtype != object
    assert result == pytest.approx([4.0, 1.0])


def test_bessel_ordinary_input():
    ode = BesselODE({"nu": 0})

    result = ode.derivative(2.0, np.array([3.0, 4.0]))

    assert result.dtype != object
    assert result == pytest.approx([4.0, -5.0])
