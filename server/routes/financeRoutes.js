import express from "express";
import {
    analyzeFinance,
    getInvestmentPlan,
    generateReport,
    downloadReport
} from "../controllers/financeController.js";

const router = express.Router();

router.post("/analyze", analyzeFinance);
router.post("/investment", getInvestmentPlan);
router.post("/report", generateReport);
router.post("/download", downloadReport);  

export default router;
