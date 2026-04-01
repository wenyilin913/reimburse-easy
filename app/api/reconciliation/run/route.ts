// Reconciliation Run API Route
// POST /api/reconciliation/run
//
// Accepts bank transactions, runs the matching algorithm against
// company expenses, saves results, and returns the match report.
//
// The algorithm: for each bank transaction, find the closest expense
// that matches within amount tolerance ($0.10) and date tolerance (N days).

import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

interface BankTxInput {
  date: string
  description: string
  amount: number
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient()

    // Verify auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id, role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role === 'employee') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const {
      name,
      bankTransactions,
      dateTolerance = 5,
      amountTolerance = 0.10,
    } = body as {
      name: string
      bankTransactions: BankTxInput[]
      dateTolerance: number
      amountTolerance: number
    }

    if (!name || !bankTransactions || bankTransactions.length === 0) {
      return NextResponse.json({ error: 'Name and bank transactions are required' }, { status: 400 })
    }

    // Fetch all company expenses
    const { data: expenses } = await supabase
      .from('expenses')
      .select('id, date, description, usd_amount, employee_id')
      .eq('company_id', profile.company_id)

    const allExpenses = expenses ?? []

    // Run matching algorithm
    const matched: { bankTx: BankTxInput; expenseId: string; expenseDesc: string }[] = []
    const usedExpenseIds = new Set<string>()

    for (const bt of bankTransactions) {
      let bestMatch: typeof allExpenses[0] | null = null
      let bestDateDiff = dateTolerance + 1

      for (const exp of allExpenses) {
        if (usedExpenseIds.has(exp.id)) continue

        // Check amount match
        if (Math.abs(Number(exp.usd_amount) - Math.abs(bt.amount)) > amountTolerance) continue

        // Check date match
        const btDate = new Date(bt.date).getTime()
        const expDate = new Date(exp.date).getTime()
        const dateDiff = Math.abs(btDate - expDate) / 86400000 // days

        if (dateDiff <= dateTolerance && dateDiff < bestDateDiff) {
          bestDateDiff = dateDiff
          bestMatch = exp
        }
      }

      if (bestMatch) {
        matched.push({
          bankTx: bt,
          expenseId: bestMatch.id,
          expenseDesc: bestMatch.description,
        })
        usedExpenseIds.add(bestMatch.id)
      }
    }

    const bankOnly = bankTransactions.filter(
      bt => !matched.some(m => m.bankTx === bt)
    )
    const loggedOnly = allExpenses.filter(
      e => !usedExpenseIds.has(e.id)
    )

    // Save reconciliation to database
    const { data: recon, error: reconError } = await supabase
      .from('bank_reconciliations')
      .insert({
        company_id: profile.company_id,
        created_by: user.id,
        name,
        date_tolerance: dateTolerance,
        amount_tolerance: amountTolerance,
        status: 'completed',
        summary: {
          matched: matched.length,
          bankOnly: bankOnly.length,
          loggedOnly: loggedOnly.length,
        },
      })
      .select()
      .single()

    if (reconError || !recon) {
      return NextResponse.json({ error: reconError?.message ?? 'Failed to save' }, { status: 500 })
    }

    // Save bank transactions
    if (bankTransactions.length > 0) {
      const txRows = bankTransactions.map(bt => {
        const match = matched.find(m => m.bankTx === bt)
        return {
          reconciliation_id: recon.id,
          company_id: profile.company_id,
          date: bt.date,
          description: bt.description,
          amount: bt.amount,
          matched_expense_id: match?.expenseId ?? null,
        }
      })

      await supabase.from('bank_transactions').insert(txRows)
    }

    return NextResponse.json({
      reconciliationId: recon.id,
      summary: {
        matched: matched.length,
        bankOnly: bankOnly.length,
        loggedOnly: loggedOnly.length,
      },
      matched: matched.map(m => ({
        bankDate: m.bankTx.date,
        bankDesc: m.bankTx.description,
        bankAmount: m.bankTx.amount,
        expenseId: m.expenseId,
        expenseDesc: m.expenseDesc,
      })),
      bankOnly: bankOnly.map(bt => ({
        date: bt.date,
        description: bt.description,
        amount: bt.amount,
      })),
      loggedOnly: loggedOnly.map(e => ({
        id: e.id,
        date: e.date,
        description: e.description,
        amount: Number(e.usd_amount),
      })),
    })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
