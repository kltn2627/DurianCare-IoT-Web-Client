import { translateRecommendation } from "@/lib/treatment-terms";

describe("treatment term translation", () => {
  it("never rewrites letters inside Vietnamese words", () => {
    expect(translateRecommendation("Phải luân phiên hoạt chất, kiểm tra PHI trước khi phun."))
      .toBe("Phải luân phiên hoạt chất, kiểm tra Thời gian cách ly an toàn trước khi phun.");
  });

  it("drops English section prefixes and translates durian", () => {
    expect(translateRecommendation("Biological: Ưu tiên Trichoderma spp.")).toBe("Ưu tiên Trichoderma spp.");
    expect(translateRecommendation("kiểm tra nhãn durian")).toBe("kiểm tra nhãn thuốc đăng ký cho sầu riêng");
  });
});
