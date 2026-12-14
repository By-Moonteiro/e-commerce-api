export class InsufficientStockError extends Error {
  constructor(readonly productName: string) {
    super(`Estoque insuficiente para o produto "${productName}".`);
  }
}
