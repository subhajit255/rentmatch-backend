import { model } from "mongoose";
import { ITransaction } from "../../../@types/interfaces/transaction.interface";
import ITransactionSchema from "../../schemaDefiniton/transactionSchema/transaction.schema";
const TransactionModel = model<ITransaction>("transactions", ITransactionSchema);

export default TransactionModel;
