using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PharmacyPOS.API.Migrations
{
    /// <inheritdoc />
    public partial class InitialWarehouseMigration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "WarehouseID",
                table: "Sales",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "WarehouseID",
                table: "SaleItems",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateIndex(
                name: "IX_Sales_WarehouseID",
                table: "Sales",
                column: "WarehouseID");

            migrationBuilder.CreateIndex(
                name: "IX_SaleItems_WarehouseID",
                table: "SaleItems",
                column: "WarehouseID");

            migrationBuilder.AddForeignKey(
                name: "FK_SaleItems_Warehouses_WarehouseID",
                table: "SaleItems",
                column: "WarehouseID",
                principalTable: "Warehouses",
                principalColumn: "WarehouseID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Sales_Warehouses_WarehouseID",
                table: "Sales",
                column: "WarehouseID",
                principalTable: "Warehouses",
                principalColumn: "WarehouseID",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SaleItems_Warehouses_WarehouseID",
                table: "SaleItems");

            migrationBuilder.DropForeignKey(
                name: "FK_Sales_Warehouses_WarehouseID",
                table: "Sales");

            migrationBuilder.DropIndex(
                name: "IX_Sales_WarehouseID",
                table: "Sales");

            migrationBuilder.DropIndex(
                name: "IX_SaleItems_WarehouseID",
                table: "SaleItems");

            migrationBuilder.DropColumn(
                name: "WarehouseID",
                table: "Sales");

            migrationBuilder.DropColumn(
                name: "WarehouseID",
                table: "SaleItems");
        }
    }
}
