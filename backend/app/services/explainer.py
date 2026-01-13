from typing import Dict
import google.generativeai as genai
from ..config import settings
import logging

logger = logging.getLogger(__name__)

class AIExplainer:
    """Generate human-readable explanations for AI predictions using LLM"""
    
    def __init__(self):
        genai.configure(api_key=settings.GEMINI_API_KEY)
        self.model = genai.GenerativeModel('gemini-pro')
    
    def calculate_feature_importance(self, features: Dict) -> Dict[str, float]:
        """
        Calculate feature importance scores
        
        In production, this would come from the ML model (e.g., SHAP values)
        For now, using heuristic approach
        """
        importance = {}
        
        # Rate of rise is critical
        rate = abs(features.get('rate_of_rise', 0))
        importance['rate_of_rise'] = min(100, rate * 20)
        
        # Distance to danger
        distance = features.get('distance_to_danger', 10)
        if distance < 1:
            importance['distance_to_danger'] = 90
        elif distance < 2:
            importance['distance_to_danger'] = 60
        else:
            importance['distance_to_danger'] = 30
        
        # Current severity
        severity = features.get('current_severity', 'NORMAL')
        severity_scores = {'DANGER': 100, 'WARNING': 75, 'ALERT': 50, 'NORMAL': 20}
        importance['current_severity'] = severity_scores.get(severity, 20)
        
        # Trend
        trend_6h = abs(features.get('trend_6h', 0))
        importance['trend_6h'] = min(100, trend_6h * 15)
        
        # Normalize to sum to 100
        total = sum(importance.values())
        if total > 0:
            importance = {k: (v/total)*100 for k, v in importance.items()}
        
        return importance
    
    def generate_explanation(
        self,
        prediction: Dict,
        features: Dict,
        feature_importance: Dict
    ) -> str:
        """
        Generate natural language explanation using Gemini LLM
        
        Args:
            prediction: Prediction results
            features: Engineered features
            feature_importance: Feature importance scores
        
        Returns:
            Human-readable explanation text
        """
        
        # Prepare context for LLM
        prompt = f"""
You are an AI flood prediction system explaining your forecast to emergency management officials.

Prediction Details:
- Predicted Water Level: {prediction['predicted_level']} meters
- Predicted Severity: {prediction['predicted_severity']}
- Confidence: {prediction['confidence_score']}%
- Time Horizon: {prediction.get('prediction_horizon_hours', 6)} hours

Current Conditions:
- Current Water Level: {features.get('current_level', 0)} meters
- Rate of Rise: {features.get('rate_of_rise', 0)} m/hour
- Distance to Danger Level: {features.get('distance_to_danger', 0)} meters
- Current Severity: {features.get('current_severity', 'NORMAL')}
- 6-hour Trend: {features.get('trend_6h', 0)} meters

Top Contributing Factors (Feature Importance):
{self._format_feature_importance(feature_importance)}

Generate a clear, concise explanation (2-3 sentences) that:
1. States the prediction and its severity level
2. Explains the main factors driving this prediction
3. Provides actionable context for decision-makers

Keep it professional, factual, and avoid technical jargon.
"""
        
        try:
            response = self.model.generate_content(prompt)
            explanation = response.text.strip()
            logger.info(f"Generated explanation for prediction {prediction['station_id']}")
            return explanation
        
        except Exception as e:
            logger.error(f"Error generating explanation: {str(e)}")
            # Fallback to template-based explanation
            return self._generate_fallback_explanation(prediction, features)
    
    def _format_feature_importance(self, importance: Dict[str, float]) -> str:
        """Format feature importance for prompt"""
        sorted_features = sorted(importance.items(), key=lambda x: x[1], reverse=True)
        return "\n".join([f"- {k}: {v:.1f}%" for k, v in sorted_features[:3]])
    
    def _generate_fallback_explanation(self, prediction: Dict, features: Dict) -> str:
        """Generate template-based explanation if LLM fails"""
        severity = prediction['predicted_severity']
        level = prediction['predicted_level']
        rate = features.get('rate_of_rise', 0)
        
        if severity == 'DANGER':
            return f"CRITICAL: Water level predicted to reach {level}m (DANGER level) within {prediction.get('prediction_horizon_hours', 6)} hours. Rising rapidly at {rate:.2f} m/hour. Immediate action recommended."
        elif severity == 'WARNING':
            return f"WARNING: Water level forecast at {level}m (WARNING level). Current rate of rise is {rate:.2f} m/hour. Close monitoring required."
        elif severity == 'ALERT':
            return f"ALERT: Water level expected to reach {level}m (ALERT level). Gradual rise observed. Prepare for potential escalation."
        else:
            return f"NORMAL: Water level predicted to remain at {level}m. Conditions stable with rate of change at {rate:.2f} m/hour."
    
    def explain_prediction(self, prediction: Dict) -> Dict:
        """
        Complete explanation pipeline
        
        Args:
            prediction: Prediction dict with features_used
        
        Returns:
            Dict with feature importance and explanation text
        """
        features = prediction.get('features_used', {})
        
        # Calculate feature importance
        feature_importance = self.calculate_feature_importance(features)
        
        # Generate natural language explanation
        explanation_text = self.generate_explanation(
            prediction, 
            features, 
            feature_importance
        )
        
        return {
            'feature_importance': feature_importance,
            'explanation_text': explanation_text
        }