import type { Currency, User } from "@cryptosim/shared";
import { useEffect, useState } from "react";
import "../assets/holdings_list.css";

interface HoldingsListProps {
    user: User
};

interface HoldingData {
    symbol: Currency;
    quantity: number;
    value: number;
    costBasis: number;
    pnl: number;
};

export default function HoldingsList({ user }: HoldingsListProps){
    const [holdingsData, setHoldingsData] = useState<HoldingData[]>();

    useEffect(() => {
        let data: HoldingData[] = [];

        async function getHoldingData(){
            data = [];
            
            if(user.holdings){
                for(let holding of user.holdings){
                    let priceNow = await (await fetch(`/api/market/price/${holding.symbol}`)).json();
                    let value = holding.quantity * priceNow;
                    let basis = holding.quantity * Number(holding.priceAtPurchase.toString());
                    let pnl = value - basis;
    
                    data.push({
                        symbol: holding.symbol as Currency,
                        quantity: holding.quantity,
                        value: value,
                        costBasis: basis,
                        pnl: pnl
                    });
                }
            }
        }

        getHoldingData().then(() => {
            setHoldingsData(data);
        }).catch(err => {
            console.error(err);
        });

        const interval = setInterval(() => {
            getHoldingData().then(() => {
                setHoldingsData(data);
            }).catch(err => {
                console.error(err);
            });
        }, 5000);

        return () => {
            clearInterval(interval);
        }
    }, []);

    return (
        <section className="panel table-panel" aria-labelledby="holdings-title">
            <header className="panel-header">
                <h2 id="holdings-title" className="panel-title">Holdings</h2>
                <div className="muted">as of today</div>
            </header>
            <div className="table-wrap">
                <table className="table" role="grid">
                <thead>
                    <tr>
                        <th scope="col">Asset</th>
                        <th scope="col">Qty</th>
                        <th scope="col">Value</th>
                        <th scope="col">Cost Basis</th>
                        <th scope="col">PnL</th>
                    </tr>
                </thead>
                <tbody>
                    {
                        holdingsData?.map((holding, index) => (
                            <tr key={index}>
                                <td><strong>{holding.symbol}</strong></td>
                                <td>{holding.quantity}</td>
                                <td>${holding.value.toFixed(2)}</td>
                                <td>${holding.costBasis.toFixed(2)}</td>
                                <td className={(holding.pnl > 0) ? "up" : "down"}>{(holding.pnl > 0) ? "+" : "-"}${Math.abs(holding.pnl).toFixed(2)}</td>
                            </tr>
                        ))
                    }
                </tbody>
                </table>
            </div>
        </section>
    );
}