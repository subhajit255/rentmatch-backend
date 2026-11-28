import express from "express";

const app = express();

app.use("/auth", require("./auth/auth.routes"));
app.use("/group-owner", require("./group-owner/group-owner.routes"));
app.use("/landlord", require("./landlord/landlord.routes"));
app.use("/propaty-manager", require("./propatyManager/propatyManager.routes"));
app.use("/tenant", require("./tenant/tenant.routes"));
app.use("/user-managment", require("./userManagment/userManagment.routes"));
app.use("/cms", require("./cms/cms.routes"));
app.use("/", require("./common/common.routes"));
app.use("/dashboard", require("./dashboard/dashboard.routes"));
app.use("/message", require("./message/message.routes"));
app.use("/notification", require("./notification/notification.routes"));
app.use("/role-permission", require("./rolePermission/rolePermission.routes"));
app.use("/user-preference", require("./userPreference/userPreference.routes"));

module.exports = app;
