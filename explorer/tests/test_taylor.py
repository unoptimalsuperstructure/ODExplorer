import math
import pytest
from explorer.taylor import TaylorSeries


DEGREE = 5


def make_variable(value=0.0):
    return TaylorSeries.variable(value, DEGREE)


def test_constant():
    series = TaylorSeries.constant(3, DEGREE)

    assert series.coefficients == [3, 0.0, 0.0, 0.0, 0.0, 0.0]


def test_variable():
    series = make_variable(2)

    assert series.coefficients == [2, 1.0, 0.0, 0.0, 0.0, 0.0]


def test_addition():
    x = make_variable()
    result = x + 2

    assert result.coefficients == [2, 1.0, 0.0, 0.0, 0.0, 0.0]


def test_subtraction():
    x = make_variable()
    result = 3 - x

    assert result.coefficients == [3, -1.0, 0.0, 0.0, 0.0, 0.0]


def test_multiplication():
    x = make_variable()
    result = x * x

    assert result.coefficients == [0.0, 0.0, 1.0, 0.0, 0.0, 0.0]


def test_reciprocal():
    x = make_variable(1)
    result = x.reciprocal()

    assert result.coefficients == pytest.approx([1, -1, 1, -1, 1, -1])


def test_division():
    x = make_variable()
    result = 1 / (1 - x)

    assert result.coefficients == pytest.approx([1, 1, 1, 1, 1, 1])


def test_integer_power():
    x = make_variable()
    result = x ** 3

    assert result.coefficients == pytest.approx(
        [0, 0, 0, 1, 0, 0]
    )


def test_negative_integer_power():
    x = make_variable(1)
    result = x ** -1

    assert result.coefficients == pytest.approx(
        [1, -1, 1, -1, 1, -1]
    )


def test_exponential():
    x = make_variable()
    result = x.exp()

    assert result.coefficients == pytest.approx([
        1,
        1,
        1 / math.factorial(2),
        1 / math.factorial(3),
        1 / math.factorial(4),
        1 / math.factorial(5),
    ])


def test_logarithm():
    x = make_variable()
    result = (1 + x).log()

    assert result.coefficients == pytest.approx([
        0,
        1,
        -1 / 2,
        1 / 3,
        -1 / 4,
        1 / 5,
    ])


def test_sine():
    x = make_variable()
    result = x.sin()

    assert result.coefficients == pytest.approx([
        0,
        1,
        0,
        -1 / math.factorial(3),
        0,
        1 / math.factorial(5),
    ])


def test_cosine():
    x = make_variable()
    result = x.cos()

    assert result.coefficients == pytest.approx([
        1,
        0,
        -1 / math.factorial(2),
        0,
        1 / math.factorial(4),
        0,
    ])


def test_evaluate():
    x = make_variable()
    series = 1 + x + x**2

    assert series.evaluate(2) == pytest.approx(7)


def test_exp_log_round_trip():
    x = make_variable(2)
    result = x.log().exp()

    assert result.coefficients == pytest.approx(x.coefficients)


def test_sine_cosine_identity():
    x = make_variable()
    result = x.sin() ** 2 + x.cos() ** 2

    assert result.coefficients == pytest.approx(
        [1, 0, 0, 0, 0, 0]
    )


def test_mismatched_degrees():
    x = TaylorSeries.variable(0, 3)
    y = TaylorSeries.constant(1, 5)

    with pytest.raises(ValueError, match="degrees must match"):
        _ = x + y


def test_division_by_zero_constant():
    x = make_variable()

    with pytest.raises(ValueError, match="zero constant term"):
        _ = 1 / x


def test_logarithm_of_nonpositive_constant():
    x = make_variable(-1)

    with pytest.raises(ValueError, match="positive constant term"):
        x.log()


def test_variable_requires_positive_degree():
    with pytest.raises(ValueError, match="at least 1"):
        TaylorSeries.variable(0, 0)


def test_empty_coefficients():
    with pytest.raises(ValueError, match="At least one coefficient"):
        TaylorSeries([])


def test_multiplication_of_nontrivial_series():
    x = make_variable()
    result = (1 + x + x**2) * (1 - x)

    assert result.coefficients == pytest.approx(
        [1, 0, 0, -1, 0, 0]
    )