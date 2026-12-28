/* Clipboard receipt generation for completed loans. */
// Builds a receipt from a returned Loan and its related records, then copies it with Clipboard API.
async function copyLoanReceipt(reference) {

    // Find the completed loan
    const loan = state.loans.find(
        item => item.reference === reference
    );

    if (!loan || loan.status !== "Returned") {
        showFeedback(
            "Completed loan receipt could not be found.",
            "error"
        );
        return;
    }

    // Retrieve the borrower and equipment
    const borrower = state.borrowers.find(
        item => item.id === loan.borrowerId
    );

    const equipment = state.equipment.find(
        item => item.assetTag === loan.assetTag
    );

    if (!borrower || !equipment) {
        showFeedback(
            "Receipt information is incomplete.",
            "error"
        );
        return;
    }

    // Determine whether the borrower owes money or receives a refund
    const settlementText = loan.settlement < 0
        ? `Refund: ${money(Math.abs(loan.settlement))}`
        : `Amount Due: ${money(loan.settlement)}`;

    // Format the receipt
    const receipt = `
========== TECHLEND ==========
       EQUIPMENT LOAN RECEIPT

Loan Reference: ${loan.reference}

BORROWER
Name: ${borrower.name}
ID: ${borrower.id}
Type: ${borrower.type}

EQUIPMENT
Asset Tag: ${equipment.assetTag}
Name: ${equipment.name}
Category: ${equipment.category}

LOAN DETAILS
Loan Date: ${loan.loanDate}
Due Date: ${loan.dueDate}
Return Date: ${loan.returnDate}
Return Condition: ${loan.returnCondition}

CHARGES
Usage Fee: ${money(loan.usageFee)}
Late Fee: ${money(loan.lateFee)}
Damage Charge: ${money(loan.damageCharge)}
Deposit Held: ${money(loan.depositHeld)}

SETTLEMENT
Assessed charges: ${money(loan.charges)}
Amount paid: ${money(loan.amountPaid)}
${settlementText}

==============================
IT SERVICES - EQUIPMENT DESK
       Thank you.
==============================
`;

    // Copy receipt using the Clipboard API
    try {

        await navigator.clipboard.writeText(receipt);

        showFeedback(
            `Receipt for ${loan.reference} copied successfully.`
        );

    } catch (error) {

        showFeedback(
            "Unable to copy receipt. Check clipboard permissions.",
            "error"
        );

        console.error("Receipt copying failed:", error);
    }
}

