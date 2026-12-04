import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLetterboxdUsername1796400000000 implements MigrationInterface {
  name = 'AddLetterboxdUsername1796400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_settings" ADD COLUMN "letterboxdUsername" varchar`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_settings" DROP COLUMN "letterboxdUsername"`
    );
  }
}
