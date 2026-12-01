import bcrypt from 'bcryptjs';

/**
 * Adaptador Secundario (Criptografía) para hashing y verificación de contraseñas.
 */
export class BcryptPasswordHasher {
  constructor(rounds = 12) {
    this.rounds = rounds;
  }

  async hash(plainPassword) {
    return bcrypt.hash(plainPassword, this.rounds);
  }

  async verify(plainPassword, hash) {
    return bcrypt.compare(plainPassword, hash);
  }
}
