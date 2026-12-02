"""Idempotent demo seed script for hackathon/evaluation mode.

Runs after Alembic migrations in the `migrate` container. When ENV is
'development' or 'test' and SEED_DEMO_DATA is truthy, ensures the fixed
demo user (`dev-user-hackathon`) exists with prefilled preferences and seeds
sample customers, suppliers, and transactions if none exist yet.
"""

from __future__ import annotations

import asyncio
import os
import sys
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import uuid4

# Allow importing `src.*` from the backend image's `/app` directory.
if "/app" not in sys.path:
    sys.path.insert(0, "/app")

from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlmodel import col, select
from src.core.constants import SupportedLanguage
from src.models.customer import Customer
from src.models.supplier import Supplier
from src.models.transaction import (
    CustomerTransaction,
    CustomerTransactionType,
    SupplierTransaction,
    SupplierTransactionType,
)
from src.models.user import User

DEMO_USER_ID = "dev-user-hackathon"


def _is_truthy(value: str | None, *, default: bool = True) -> bool:
    if value is None:
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


async def seed_demo_data() -> None:
    env = os.getenv("ENV", "development").strip().lower()
    if env not in ("development", "test"):
        print(f"[seed_demo] Skipping seed: ENV={env!r} is not development/test.")
        return

    if not _is_truthy(os.getenv("SEED_DEMO_DATA"), default=True):
        print("[seed_demo] Skipping seed: SEED_DEMO_DATA is disabled.")
        return

    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        print("[seed_demo] Skipping seed: DATABASE_URL is not set.")
        return

    engine = create_async_engine(database_url, echo=False)
    now = datetime.now(UTC)

    try:
        async with AsyncSession(engine, expire_on_commit=False) as session:
            user = (
                await session.execute(select(User).where(col(User.id) == DEMO_USER_ID))
            ).scalar_one_or_none()

            if user is None:
                user = User(
                    id=DEMO_USER_ID,
                    email="demo@kathavaani.local",
                    display_name="Demo Shopkeeper",
                    preferred_language=SupportedLanguage.ENGLISH,
                    onboarding_completed=True,
                    voice_recording_consent=False,
                    shop_name="Lakshmi Kirana Store",
                    upi_id="lakshmikirana@upi",
                    created_at=now,
                    updated_at=now,
                )
                session.add(user)
                await session.flush()
                print(f"[seed_demo] Created demo user {DEMO_USER_ID!r} with prefilled preferences.")
            else:
                print(f"[seed_demo] Demo user {DEMO_USER_ID!r} already exists.")

            customer_count = (
                await session.execute(
                    select(func.count()).select_from(Customer).where(col(Customer.user_id) == DEMO_USER_ID)
                )
            ).scalar_one()
            supplier_count = (
                await session.execute(
                    select(func.count()).select_from(Supplier).where(col(Supplier.user_id) == DEMO_USER_ID)
                )
            ).scalar_one()

            if customer_count > 0 or supplier_count > 0:
                await session.commit()
                print(
                    f"[seed_demo] Existing ledger data found ({customer_count} customers, "
                    f"{supplier_count} suppliers). Skipping sample parties/transactions."
                )
                return

            # Seed sample customers and transactions
            ramesh_id = uuid4()
            sita_id = uuid4()
            arjun_id = uuid4()

            customers = [
                Customer(
                    id=ramesh_id,
                    user_id=DEMO_USER_ID,
                    name="Ramesh Kumar",
                    phone="+919876543210",
                    aliases=["Ramesh", "Ramesh Ji"],
                    outstanding_balance=Decimal("800.00"),
                    last_txn_at=now - timedelta(hours=4),
                    created_at=now - timedelta(days=5),
                    updated_at=now - timedelta(hours=4),
                ),
                Customer(
                    id=sita_id,
                    user_id=DEMO_USER_ID,
                    name="Sita Devi",
                    phone="+919811223344",
                    aliases=["Sita"],
                    outstanding_balance=Decimal("450.00"),
                    last_txn_at=now - timedelta(days=1),
                    created_at=now - timedelta(days=4),
                    updated_at=now - timedelta(days=1),
                ),
                Customer(
                    id=arjun_id,
                    user_id=DEMO_USER_ID,
                    name="Arjun Patel",
                    phone="+919900112233",
                    aliases=["Arjun"],
                    outstanding_balance=Decimal("0.00"),
                    last_txn_at=now - timedelta(days=2),
                    created_at=now - timedelta(days=6),
                    updated_at=now - timedelta(days=2),
                ),
            ]
            session.add_all(customers)

            customer_txns = [
                CustomerTransaction(
                    id=uuid4(),
                    user_id=DEMO_USER_ID,
                    customer_id=ramesh_id,
                    type=CustomerTransactionType.CREDIT_GIVEN,
                    amount=Decimal("1200.00"),
                    note="Monthly groceries and rice bag",
                    idempotency_key="demo-seed-cust-1-txn-1",
                    balance_after=Decimal("1200.00"),
                    created_at=now - timedelta(days=3),
                ),
                CustomerTransaction(
                    id=uuid4(),
                    user_id=DEMO_USER_ID,
                    customer_id=ramesh_id,
                    type=CustomerTransactionType.PAYMENT_RECEIVED,
                    amount=Decimal("400.00"),
                    note="Partial cash payment",
                    idempotency_key="demo-seed-cust-1-txn-2",
                    balance_after=Decimal("800.00"),
                    created_at=now - timedelta(hours=4),
                ),
                CustomerTransaction(
                    id=uuid4(),
                    user_id=DEMO_USER_ID,
                    customer_id=sita_id,
                    type=CustomerTransactionType.CREDIT_GIVEN,
                    amount=Decimal("450.00"),
                    note="Cooking oil and pulses",
                    idempotency_key="demo-seed-cust-2-txn-1",
                    balance_after=Decimal("450.00"),
                    created_at=now - timedelta(days=1),
                ),
                CustomerTransaction(
                    id=uuid4(),
                    user_id=DEMO_USER_ID,
                    customer_id=arjun_id,
                    type=CustomerTransactionType.CREDIT_GIVEN,
                    amount=Decimal("600.00"),
                    note="Dairy and snacks",
                    idempotency_key="demo-seed-cust-3-txn-1",
                    balance_after=Decimal("600.00"),
                    created_at=now - timedelta(days=4),
                ),
                CustomerTransaction(
                    id=uuid4(),
                    user_id=DEMO_USER_ID,
                    customer_id=arjun_id,
                    type=CustomerTransactionType.PAYMENT_RECEIVED,
                    amount=Decimal("600.00"),
                    note="Settled via UPI",
                    idempotency_key="demo-seed-cust-3-txn-2",
                    balance_after=Decimal("0.00"),
                    created_at=now - timedelta(days=2),
                ),
            ]
            session.add_all(customer_txns)

            # Seed sample suppliers and transactions
            balaji_id = uuid4()
            metro_id = uuid4()

            suppliers = [
                Supplier(
                    id=balaji_id,
                    user_id=DEMO_USER_ID,
                    name="Sri Balaji Wholesale",
                    phone="+919845012345",
                    aliases=["Balaji Traders"],
                    outstanding_balance=Decimal("3000.00"),
                    last_txn_at=now - timedelta(hours=12),
                    created_at=now - timedelta(days=7),
                    updated_at=now - timedelta(hours=12),
                ),
                Supplier(
                    id=metro_id,
                    user_id=DEMO_USER_ID,
                    name="Metro Dairy Distributors",
                    phone="+919822334455",
                    aliases=["Metro Dairy"],
                    outstanding_balance=Decimal("1500.00"),
                    last_txn_at=now - timedelta(days=1, hours=6),
                    created_at=now - timedelta(days=5),
                    updated_at=now - timedelta(days=1, hours=6),
                ),
            ]
            session.add_all(suppliers)

            supplier_txns = [
                SupplierTransaction(
                    id=uuid4(),
                    user_id=DEMO_USER_ID,
                    supplier_id=balaji_id,
                    type=SupplierTransactionType.CREDIT_RECEIVED,
                    amount=Decimal("5000.00"),
                    note="10x rice bags stock",
                    idempotency_key="demo-seed-sup-1-txn-1",
                    balance_after=Decimal("5000.00"),
                    created_at=now - timedelta(days=5),
                ),
                SupplierTransaction(
                    id=uuid4(),
                    user_id=DEMO_USER_ID,
                    supplier_id=balaji_id,
                    type=SupplierTransactionType.PAYMENT_MADE,
                    amount=Decimal("2000.00"),
                    note="Advance bank transfer",
                    idempotency_key="demo-seed-sup-1-txn-2",
                    balance_after=Decimal("3000.00"),
                    created_at=now - timedelta(hours=12),
                ),
                SupplierTransaction(
                    id=uuid4(),
                    user_id=DEMO_USER_ID,
                    supplier_id=metro_id,
                    type=SupplierTransactionType.CREDIT_RECEIVED,
                    amount=Decimal("1500.00"),
                    note="Weekly milk and curd crate",
                    idempotency_key="demo-seed-sup-2-txn-1",
                    balance_after=Decimal("1500.00"),
                    created_at=now - timedelta(days=1, hours=6),
                ),
            ]
            session.add_all(supplier_txns)

            await session.commit()
            print("[seed_demo] Seeded 3 customers, 2 suppliers, and 8 sample transactions.")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_demo_data())
