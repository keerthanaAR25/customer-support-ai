"""
Pulls the REAL Banking77 dataset (PolyAI/banking77 on Hugging Face) and maps
a sample of its 77 fine-grained banking intents onto this project's 6
categories (billing, refund, technical, product, complaint, faq), appending
them to datasets/sample_queries.json as genuine, citable academic test data.



    pip install datasets
    python datasets/load_banking77.py

Citation: Casanueva et al., "Efficient Intent Detection with Dual Sentence
Encoders" (2020) — https://huggingface.co/datasets/PolyAI/banking77
"""
import json
import os
import random

# Banking77's 77 fine-grained labels mapped onto our 6 broader categories.
# Labels not listed here are skipped (not clearly mappable to our categories
# without forcing a bad fit — better to omit than mislabel).
LABEL_MAP = {
    # billing
    "card_payment_fee_charged": "billing",
    "transfer_fee_charged": "billing",
    "extra_charge_on_statement": "billing",
    "wrong_amount_of_cash_received": "billing",
    "cash_withdrawal_charge": "billing",
    "transaction_charged_twice": "billing",
    # refund
    "refund_not_showing_up": "refund",
    "Refund_not_showing_up": "refund",
    "beneficiary_not_allowed": "refund",
    "cancel_transfer": "refund",
    "reverted_card_payment?": "refund",
    # technical
    "card_not_working": "technical",
    "pin_blocked": "technical",
    "unable_to_verify_identity": "technical",
    "verify_source_of_funds": "technical",
    "app_stuck": "technical",
    "passcode_forgotten": "technical",
    "declined_card_payment": "technical",
    # product
    "card_delivery_estimate": "product",
    "compare_fees": "product",
    "supported_cards_and_currencies": "product",
    "exchange_rate": "product",
    "fiat_currency_support": "product",
    # complaint
    "complaint": "complaint",
    "unhappy": "complaint",
    "wrong_exchange_rate_for_cash_withdrawal": "complaint",
    # faq
    "getting_spare_card": "faq",
    "country_support": "faq",
    "contactless_not_working": "faq",
    "top_up_by_bank_transfer_charge": "faq",
}

SAMPLES_PER_LABEL = 3
OUTPUT_PATH = os.path.join(os.path.dirname(__file__), "sample_queries.json")


def main():
    try:
        from datasets import load_dataset
    except ImportError:
        print("Run: pip install datasets")
        return

    print("Downloading Banking77 from Hugging Face...")
    ds = load_dataset("PolyAI/banking77", split="test")
    label_names = ds.features["label"].names

    by_label = {}
    for row in ds:
        label_name = label_names[row["label"]]
        by_label.setdefault(label_name, []).append(row["text"])

    new_entries = []
    for banking_label, our_category in LABEL_MAP.items():
        examples = by_label.get(banking_label, [])
        if not examples:
            continue
        sample = random.sample(examples, min(SAMPLES_PER_LABEL, len(examples)))
        for text in sample:
            new_entries.append({
                "query": text,
                "expected_intents": [our_category],
                "source": "Banking77 (PolyAI/banking77, Casanueva et al. 2020)",
                "original_label": banking_label,
            })

    # Merge with existing hand-authored queries rather than overwrite them
    existing = []
    if os.path.exists(OUTPUT_PATH):
        with open(OUTPUT_PATH, encoding="utf-8") as f:
            existing = json.load(f)

    combined = existing + new_entries
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(combined, f, indent=2, ensure_ascii=False)

    print(f"Added {len(new_entries)} real Banking77 examples across {len(LABEL_MAP)} mapped labels.")
    print(f"Total queries in {OUTPUT_PATH}: {len(combined)}")


if __name__ == "__main__":
    main()