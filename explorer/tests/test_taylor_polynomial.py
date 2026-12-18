import math

import pytest

from explorer.odes import (
    ExponentialODE,
    NewtonODE,
    QuadraticODE,
    ReciprocalODE,
    SecondOrderLinearODE,
    PolynomialForcing,
    BesselODE
)
from explorer.taylor import taylor_polynomial, TaylorInputError, TaylorSingularityError, TaylorComputationError


def test_exponential_polynomial():
    ode = ExponentialODE({"k": 2})

    result = taylor_polynomial(ode, 0, 3, 5)

    expected = [
        3,
        6,
        6,
        4,
        2,
        0.8,
    ]

    assert result == pytest.approx(expected)


def test_newton_polynomial():
    ode = NewtonODE({"k": 2, "T_a": 20})

    result = taylor_polynomial(ode, 0, 30, 4)

    expected = [
        30,
        -20,
        20,
        -40 / 3,
        20 / 3,
    ]

    assert result == pytest.approx(expected)


def test_quadratic_polynomial():
    ode = QuadraticODE()

    result = taylor_polynomial(ode, 0, 1, 5)

    assert result == pytest.approx([1, 1, 1, 1, 1, 1])


def test_quadratic_polynomial_shifted_centre():
    ode = QuadraticODE()

    result = taylor_polynomial(ode, 0.5, 2, 4)

    assert result == pytest.approx([2, 4, 8, 16, 32])


def test_reciprocal_polynomial():
    ode = ReciprocalODE()

    result = taylor_polynomial(ode, 2, 1, 4)

    expected = [
        1,
        1 / 2,
        -1 / 8,
        1 / 24,
        -1 / 64,
    ]

    assert result == pytest.approx(expected)


def test_second_order_polynomial():
    ode = SecondOrderLinearODE(
        {"a": 1, "b": 0, "c": 1},
        PolynomialForcing({"p": 0, "q": 0, "r": 0}),
    )

    result = taylor_polynomial(ode, 0, [1, 0], 5)

    expected = [
        1,
        0,
        -1 / 2,
        0,
        1 / 24,
        0,
    ]

    assert result == pytest.approx(expected)


def test_invalid_degree():
    ode = ExponentialODE({"k": 1})

    with pytest.raises(TaylorInputError):
        taylor_polynomial(ode, 0, 1, 0)

    with pytest.raises(TaylorInputError):
        taylor_polynomial(ode, 0, 1, 11)


def test_invalid_initial_conditions():
    ode = ExponentialODE({"k": 1})

    with pytest.raises(TaylorInputError):
        taylor_polynomial(ode, 0, float("nan"), 5)

    with pytest.raises(TaylorInputError):
        taylor_polynomial(ode, float("inf"), 1, 5)


def test_reciprocal_singular_centre():
    ode = ReciprocalODE()

    with pytest.raises(TaylorSingularityError):
        taylor_polynomial(ode, 0, 1, 5)


def test_bessel_singular_centre():
    ode = BesselODE({"nu": 0})

    with pytest.raises(TaylorSingularityError):
        taylor_polynomial(ode, 0, [1, 0], 5)


def test_non_finite_coefficients():
    ode = ExponentialODE({"k": 1000})

    with pytest.raises(TaylorComputationError):
        taylor_polynomial(ode, 0, 1e308, 5)


class FailingSecondOrderODE:
    def validate_taylor_center(self, x0):
        pass

    def derivative(self, x, y):
        raise ArithmeticError("Test failure")


def test_second_order_computation_error():
    ode = FailingSecondOrderODE()

    with pytest.raises(TaylorComputationError):
        taylor_polynomial(ode, 0, [1, 0], 3)


class NonFiniteSecondOrderODE:
    def validate_taylor_center(self, x0):
        pass

    def derivative(self, x, y):
        return [y[1], float("inf")]


def test_non_finite_second_order_coefficients():
    ode = NonFiniteSecondOrderODE()

    with pytest.raises(TaylorComputationError):
        taylor_polynomial(ode, 0, [1, 0], 3)