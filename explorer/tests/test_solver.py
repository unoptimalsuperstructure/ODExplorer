import numpy as np
import pytest

from ..odes import (
    LogisticODE,
    QuadraticODE,
    SecondOrderLinearODE,
    ExponentialForcing,
    BesselODE,
)

from ..solver import (
    euler_method,
    heun_method,
    rk4_method,
)

methods = [euler_method, heun_method, rk4_method]

@pytest.mark.parametrize("method", methods)
@pytest.mark.parametrize(
    "x0, y0, h, x_end",
    [
        (1, 1, 0.01, 1),       # x_end == x0
        (2, 1, 0.01, 1),       # x_end < x0
        (0, 1, 0.0001, 1),     # h too small
        (0, 1, 1.1, 2),        # h too large
        (0, 1, 0.5, 0.4),      # h exceeds interval
        (np.inf, 1, 0.1, 1),   # non-finite x0
        (0, 1, np.inf, 1),     # non-finite h
        (0, 1, 0.1, np.nan),   # non-finite x_end
        (0, np.nan, 0.1, 1),   # non-finite initial state
    ],
)
def test_invalid_inputs(method, x0, y0, h, x_end):
    with pytest.raises(ValueError):
        method(lambda x, y: y, x0, y0, h, x_end)


@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.01, 0.02),
        (heun_method, 0.01, 0.001),
        (rk4_method, 0.1, 0.00001),
    ],
)
def test_exponential_solution(method, h, tolerance):
    result = method(
        lambda x, y: y,
        x0=0,
        y0=1,
        h=h,
        x_end=1,
    )

    assert abs(result[-1][1] - np.e) < tolerance

@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.01, 0.001),
        (heun_method, 0.01, 0.0001),
        (rk4_method, 0.1, 0.0001),
    ],
)
def test_logistic_solution(method, h, tolerance):
    ode = LogisticODE({"r": 5, "K": 100})

    result = method(
        ode.derivative,
        x0=0,
        y0=1,
        h=h,
        x_end=3,
    )

    expected = 100 / (1 + 99 * np.exp(-15))

    assert abs(result[-1][1] - expected) < tolerance

@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.001, 1.2),
        (heun_method, 0.001, 0.005),
        (rk4_method, 0.001, 0.000001),
    ],
)
def test_quadratic_solution(method, h, tolerance):
    ode = QuadraticODE()

    result = method(
        ode.derivative,
        x0=0,
        y0=1,
        h=h,
        x_end=0.95,
    )

    expected = 20

    assert abs(result[-1][1] - expected) < tolerance

@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.01, 0.02),
        (heun_method, 0.01, 0.001),
        (rk4_method, 0.1, 0.00001),
    ],
)
def test_kirchhoff_solution(method, h, tolerance):
    forcing = ExponentialForcing({"A": 6, "k": -2})

    ode = SecondOrderLinearODE(
        parameters={"a": 1, "b": 4, "c": 4},
        forcing=forcing,
    )

    result = method(
        ode.derivative,
        x0=0,
        y0=np.array([6, 6]),
        h=h,
        x_end=3,
    )

    expected = np.array([
        np.exp(-6) * (6 + 18 * 3 + 3 * 3**2),
        np.exp(-6) * (6 - 30 * 3 - 6 * 3**2),
    ])

    np.testing.assert_allclose(
        result[-1][1],
        expected,
        rtol=0,
        atol=tolerance,
    )

@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.01, 0.005),
        (heun_method, 0.01, 0.0001),
        (rk4_method, 0.1, 0.00001),
    ],
)
def test_bessel_solution(method, h, tolerance):
    ode = BesselODE({"nu": 0.5})

    y0 = np.sin(1)
    dy0 = np.cos(1) - 0.5 * np.sin(1)

    result = method(
        ode.derivative,
        x0=1,
        y0=np.array([y0, dy0]),
        h=h,
        x_end=3,
    )

    expected = np.array([
        np.sin(3) / np.sqrt(3),
        np.cos(3) / np.sqrt(3) - np.sin(3) / (2 * 3**1.5),
    ])

    np.testing.assert_allclose(
        result[-1][1],
        expected,
        rtol=0,
        atol=tolerance,
    )

@pytest.mark.parametrize("method", methods)
@pytest.mark.parametrize(
    "h, expected_points",
    [
        (0.25, 5),       # Exact divisibility
        (0.3, 5),        # Ordinary remainder
        (0.142857, 9),   # Tiny remainder
    ],
)
def test_endpoint_handling(method, h, expected_points):
    result = method(
        lambda x, y: 1,
        x0=0,
        y0=0,
        h=h,
        x_end=1,
    )

    assert len(result) == expected_points
    assert result[-1][0] == 1
    assert result[-1][1] == pytest.approx(1)