import { model } from "mongoose";
import { ISubscription } from "../../../@types/interfaces/subscription.interface";
import subscriptionSchema from "../../schemaDefiniton/subscriptionSchema/subscription.schema";

const SubscriptionModel = model<ISubscription>("subscriptions", subscriptionSchema);

export default SubscriptionModel;
