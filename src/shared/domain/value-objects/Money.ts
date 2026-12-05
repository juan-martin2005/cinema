const PEN_FORMATTER = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export class Money {
  public readonly amount: number;
  public readonly currency: 'PEN';

  private constructor(amount: number, currency: 'PEN' = 'PEN') {
    this.amount = roundCurrency(amount);
    this.currency = currency;
  }

  public static pen(amount: number): Money {
    return new Money(Number.isFinite(amount) ? amount : 0, 'PEN');
  }

  public static zero(): Money {
    return new Money(0, 'PEN');
  }

  public add(other: Money): Money {
    return new Money(this.amount + other.amount, this.currency);
  }

  public multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency);
  }

  public format(): string {
    return PEN_FORMATTER.format(this.amount);
  }
}
