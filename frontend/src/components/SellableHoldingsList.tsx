import type { Currency, User } from "@cryptosim/shared";
import { useEffect, useState } from "react";
import "../assets/holdings_list.css";
import Modal from "./Modal";

interface HoldingsListProps {
    user: User;
};

interface HoldingData {
    id: number;
    symbol: Currency;
    quantity: number;
    value: number;
    costBasis: number;
    pnl: number;
};

export default function SellableHoldingsList({ user }: HoldingsListProps){
    const [holdingsData, setHoldingsData] = useState<HoldingData[]>();
    const [selectedHolding, setSelectedHolding] = useState<HoldingData|null>(null);
    const [sellAmount, setSellAmount] = useState<number>(0);
    const [modalOpen, setModalOpen] = useState(false);

    async function getHoldingData(){
        let data: HoldingData[] = [];

        const req = await fetch("/api/user/holdings", { method: "GET", credentials: "include" });
        const holdings = await req.json();
        
        if(holdings){
            for(let holding of holdings){
                let priceNow = await (await fetch(`/api/market/price/${holding.symbol}`)).json();
                let value = holding.quantity * priceNow;
                let basis = holding.quantity * Number(holding.priceAtPurchase.toString());
                let pnl = value - basis;

                data.push({
                    id: holding.id,
                    symbol: holding.symbol as Currency,
                    quantity: holding.quantity,
                    value: value,
                    costBasis: basis,
                    pnl: pnl
                });
            }
        }

        return data;
    }

    const openModal = () => {
        setModalOpen(true);
        const tableWrap = document.querySelector('#sell-panel');
        tableWrap?.classList.add('modal-open');
    };
    const closeModal = () => {
        setModalOpen(false);
        const tableWrap = document.querySelector('#sell-panel');
        tableWrap?.classList.remove('modal-open');
    };

    const handleSellClick = (holding: HoldingData) => {
        setSelectedHolding(holding);
        setSellAmount(holding.quantity);
        openModal();
    };
    const confirmSell = async () => {
        if(selectedHolding){
            // Sell this holding
            try {
                const res = await fetch("/api/market/sell", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({holdingID: selectedHolding.id, amount: sellAmount})
                });
            } catch(e) {
                console.error(e);
            }
        }

        getHoldingData().then((data) => {
            setHoldingsData(data);
        }).catch(err => {
            console.error(err);
        });

        closeModal();
        setSelectedHolding(null);
        setSellAmount(0);
    };
    const cancelSell = () => {
        closeModal();
        setSelectedHolding(null);
    };

    useEffect(() => {
        getHoldingData().then((data) => {
            setHoldingsData(data);
        }).catch(err => {
            console.error(err);
        });

        const interval = setInterval(() => {
            getHoldingData().then((data) => {
                setHoldingsData(data);
            }).catch(err => {
                console.error(err);
            });
        }, 500);

        return () => {
            clearInterval(interval);
        }
    }, []);

    return (
        <>
            <div className="table-wrap">
                <table className="table" role="grid">
                    <thead>
                        <tr>
                            <th scope="col">Asset</th>
                            <th scope="col">Qty</th>
                            <th scope="col">Value</th>
                            <th scope="col">PnL</th>
                            <th scope="col">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {
                            holdingsData?.map((holding, index) => (
                                <tr key={index}>
                                    <td><strong>{holding.symbol}</strong></td>
                                    <td>{holding.quantity}</td>
                                    <td>${holding.value.toFixed(2)}</td>
                                    <td className={(holding.pnl > 0) ? "up" : "down"}>{(holding.pnl > 0) ? "+" : "-"}${Math.abs(holding.pnl).toFixed(2)}</td>
                                    <td><button className="sell-btn" onClick={async () => handleSellClick(holding)}>Sell</button></td>
                                </tr>
                            ))
                        }
                    </tbody>
                </table>
            </div>

            <Modal isOpen={modalOpen} onClose={() => closeModal()}>
                { selectedHolding &&
                    <>
                        <span>Sell {selectedHolding.symbol}</span>
                        <p>Available Quantity: {selectedHolding.quantity}</p>

                        <label>
                            Amount to Sell:
                            <input
                                type="number"
                                min={0}
                                max={selectedHolding.quantity}
                                value={sellAmount}
                                onChange={(e) => setSellAmount(Number(e.target.value))}
                            />
                        </label>

                        <div className="modal-buttons">
                            <button className="confirm-btn" onClick={confirmSell}>Confirm Sell</button>
                            <button className="cancel-btn" onClick={cancelSell}>Cancel</button>
                        </div>
                    </>
                }
            </Modal>
        </>
    );
}