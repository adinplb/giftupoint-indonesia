"""AI-powered notification and message generator using OpenAI"""
from openai import OpenAI
from typing import Optional, Dict, Any
from ..core.config import settings


class AIGenerator:
    """AI service for generating personalized messages and notifications"""

    def __init__(self):
        if settings.OPENAI_API_KEY:
            self.client = OpenAI(api_key=settings.OPENAI_API_KEY)
            self.enabled = True
        else:
            self.client = None
            self.enabled = False

    async def generate_customer_notification(
        self,
        customer_name: str,
        customer_tier: str,
        total_points: int,
        total_visits: int,
        context: str = "general",
        additional_info: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Generate a personalized notification message for a customer

        Args:
            customer_name: Customer's name
            customer_tier: Customer tier (bronze, silver, gold, platinum)
            total_points: Customer's total points
            total_visits: Number of visits
            context: Context for the message (birthday, milestone, promotion, general)
            additional_info: Additional context information

        Returns:
            AI-generated personalized message
        """
        if not self.enabled:
            return self._fallback_message(customer_name, context)

        # Build context for AI
        tier_benefits = {
            "bronze": "standard member",
            "silver": "valued member with 1.2x points multiplier",
            "gold": "VIP member with 1.5x points multiplier",
            "platinum": "Elite member with 2.0x points multiplier"
        }

        prompt = f"""Generate a warm, friendly WhatsApp message for a coffee shop loyalty program customer.

Customer Details:
- Name: {customer_name}
- Tier: {customer_tier.upper()} ({tier_benefits.get(customer_tier, 'member')})
- Points: {total_points} points
- Visits: {total_visits} times

Context: {context}
"""

        if additional_info:
            prompt += f"\nAdditional Info: {additional_info}\n"

        prompt += """
Requirements:
- Keep it under 150 words
- Be warm and personal
- Mention their tier status if it's Silver, Gold, or Platinum
- Use emojis sparingly (2-3 max)
- End with "GiftuPoint - Your Loyalty Rewards"
- Make it sound natural, not robotic
- Write in Bahasa Indonesia (Indonesian language) if the customer name suggests Indonesian context, otherwise use English
"""

        try:
            response = self.client.chat.completions.create(
                model=settings.AI_MODEL,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a friendly coffee shop marketing assistant. Generate warm, personalized messages for loyalty program customers."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                max_tokens=200,
                temperature=0.7
            )

            generated_message = response.choices[0].message.content.strip()
            return generated_message

        except Exception as e:
            print(f"AI generation error: {str(e)}")
            return self._fallback_message(customer_name, context)

    async def generate_broadcast_message(
        self,
        campaign_type: str,
        store_name: str,
        offer_details: Optional[str] = None,
        target_segment: str = "all"
    ) -> str:
        """
        Generate a broadcast message for campaigns

        Args:
            campaign_type: Type of campaign (promotion, new_product, event, seasonal)
            store_name: Name of the coffee shop
            offer_details: Details about the offer
            target_segment: Target customer segment

        Returns:
            AI-generated broadcast message
        """
        if not self.enabled:
            return self._fallback_broadcast_message(store_name, campaign_type)

        prompt = f"""Generate a WhatsApp broadcast message for a coffee shop loyalty program.

Store: {store_name}
Campaign Type: {campaign_type}
Target Segment: {target_segment}
Offer Details: {offer_details or "Not specified"}

Requirements:
- Keep it under 120 words
- Create urgency but not pushy
- Include clear call-to-action
- Use 2-3 relevant emojis
- End with "GiftuPoint - Your Loyalty Rewards"
- Write in Bahasa Indonesia (Indonesian language)
- Make it engaging and exciting
"""

        try:
            response = self.client.chat.completions.create(
                model=settings.AI_MODEL,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a creative marketing copywriter for coffee shops. Generate engaging promotional messages."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                max_tokens=180,
                temperature=0.8
            )

            generated_message = response.choices[0].message.content.strip()
            return generated_message

        except Exception as e:
            print(f"AI generation error: {str(e)}")
            return self._fallback_broadcast_message(store_name, campaign_type)

    def _fallback_message(self, customer_name: str, context: str) -> str:
        """Fallback message when AI is not available"""
        messages = {
            "general": f"Halo {customer_name}! 👋\n\nTerima kasih telah menjadi bagian dari program loyalitas kami. Kami senang melayani Anda!\n\n_GiftuPoint - Your Loyalty Rewards_",
            "birthday": f"Selamat Ulang Tahun, {customer_name}! 🎉🎂\n\nSemoga hari spesial Anda dipenuhi kebahagiaan. Nikmati reward istimewa dari kami!\n\n_GiftuPoint - Your Loyalty Rewards_",
            "milestone": f"Selamat {customer_name}! 🎊\n\nAnda telah mencapai milestone penting! Terima kasih atas kesetiaan Anda.\n\n_GiftuPoint - Your Loyalty Rewards_",
            "promotion": f"Halo {customer_name}! 🎁\n\nAda promo spesial untuk Anda! Jangan lewatkan kesempatan ini.\n\n_GiftuPoint - Your Loyalty Rewards_"
        }
        return messages.get(context, messages["general"])

    def _fallback_broadcast_message(self, store_name: str, campaign_type: str) -> str:
        """Fallback broadcast message when AI is not available"""
        return f"""🎉 Promo Spesial dari {store_name}!

Dapatkan penawaran menarik untuk member setia kami. Kunjungi toko kami sekarang!

_GiftuPoint - Your Loyalty Rewards_"""


# Singleton instance
ai_generator = AIGenerator()
